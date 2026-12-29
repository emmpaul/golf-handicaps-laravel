.DEFAULT_GOAL := help
SHELL := /bin/bash
SAIL := ./vendor/bin/sail
# Sail et docker compose ne lisent que la stack de développement : sans cela, docker-compose.yml
# à côté fait avertir chaque commande. Les cibles image* nomment leurs fichiers par -f (design D10).
export COMPOSE_FILE := compose.yaml

ifeq ($(CI),true)
RUN :=
else
RUN := $(SAIL)
endif

PHP := $(if $(RUN),$(RUN) php,php)
ARTISAN := $(if $(RUN),$(RUN) artisan,php artisan)
COMPOSER := $(if $(RUN),$(RUN) composer,composer)
PNPM := $(if $(RUN),$(RUN) pnpm,pnpm)
# Pas d'image laravelsail/php85-composer : l'image 8.4 installe vendor avec --ignore-platform-reqs.
COMPOSER_BOOTSTRAP_IMAGE := laravelsail/php84-composer:latest

.PHONY: help setup passcode-check up down dev dev-stop browser browser-stop build migrate fresh demo data-save data-restore \
	openspec \
	lint format analyse duplicates arch-test test-backend test-frontend test update-shards check \
	pipeline factory commitlint changed-code wayfinder image image-smoke image-tags perf-probe

help: ## Affiche cette aide
	@echo "Usage : make <cible>"
	@awk 'BEGIN {FS = ":.*## "} \
		/^##@ / {printf "\n%s\n", substr($$0, 5)} \
		/^[a-z-]+:.*## / {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

##@ Environnement

setup: ## Installe un clone neuf : .env, dépendances, clé, assets, consignes d'agent, migrations
	@if [ ! -f .env ]; then cp .env.example .env; echo ".env créé depuis .env.example"; fi
	@if [ ! -d vendor ]; then \
		docker run --rm -u "$$(id -u):$$(id -g)" -v "$$(pwd):/var/www/html" -w /var/www/html \
			$(COMPOSER_BOOTSTRAP_IMAGE) composer install --ignore-platform-reqs --no-interaction; fi
	$(MAKE) --no-print-directory up
	$(COMPOSER) install --no-interaction
	@if grep -qE '^APP_KEY=$$' .env; then $(ARTISAN) key:generate --ansi; fi
	$(PNPM) install --frozen-lockfile
	$(MAKE) --no-print-directory build
	$(ARTISAN) boost:update --ansi
	$(ARTISAN) migrate --force --ansi
	@$(MAKE) --no-print-directory passcode-check

passcode-check: ## Interne : signale un APP_PASSCODE vide dans .env, sans écrire de valeur
	@if ! grep -qsE "^APP_PASSCODE=['\"]?[^'\"[:space:]]" .env; then \
		echo "Attention : APP_PASSCODE est vide dans .env ; toute requête HTTP répondra 500 tant qu'il n'a pas de valeur." >&2; fi

up: ## Démarre les conteneurs et attend qu'ils soient sains
	$(SAIL) up -d --wait

down: ## Arrête les conteneurs (données conservées)
	$(SAIL) down

migrate: ## Applique les migrations en attente, sans rien effacer
	$(ARTISAN) migrate --ansi

fresh: ## Recrée la base de développement : migrations, puis les joueurs Gab, Manu et Sean, sans round
	$(ARTISAN) migrate:fresh --seed --ansi

demo: ## Recrée la base de développement et y écrit le jeu de démonstration (joueurs, rounds, photo)
	$(ARTISAN) migrate:fresh --ansi
	$(ARTISAN) db:seed --class=DemoDatabaseSeeder --ansi

# Copie de la base de développement et des photos (design D8 d'ai-pipeline). La copie s'écrit dans tmp/
# puis devient pending/ par un renommage : une copie interrompue n'est jamais prise pour une sauvegarde.
DATA_BACKUP := reports/data-backup
PHOTOS_PARENT := storage/app
define SCHEMA_RESET
set lock_timeout = '30s';
set client_min_messages = warning;
drop schema public cascade;
create schema public;
alter schema public owner to pg_database_owner;
grant usage on schema public to public;
comment on schema public is 'standard public schema';
endef
export SCHEMA_RESET
# begin et commit sont dans le flux : --single-transaction validerait un flux coupé en route.

data-save: ## Met la base de développement et les photos à l'abri dans reports/data-backup/
	@set -eo pipefail; umask 077; \
	if [ -e $(DATA_BACKUP)/pending ]; then \
		echo "Une sauvegarde attend déjà dans $(DATA_BACKUP)/pending : lancer make data-restore d'abord." >&2; exit 1; fi; \
	mkdir -p $(DATA_BACKUP) $(PHOTOS_PARENT)/photos; \
	rm -rf $(DATA_BACKUP)/tmp; mkdir $(DATA_BACKUP)/tmp; \
	trap 'rm -rf $(DATA_BACKUP)/tmp' EXIT; \
	$(SAIL) exec -T pgsql sh -c 'pg_dump --no-password -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"' > $(DATA_BACKUP)/tmp/database.sql; \
	tar -cf $(DATA_BACKUP)/tmp/photos.tar -C $(PHOTOS_PARENT) photos; \
	mv $(DATA_BACKUP)/tmp $(DATA_BACKUP)/pending; \
	echo "Base et photos sauvegardées dans $(DATA_BACKUP)/pending. Pour les remettre : make data-restore"

data-restore: ## Remet la base et les photos de make data-save, schéma compris
	@set -eo pipefail; umask 077; \
	backup=$(DATA_BACKUP)/pending; side=$(PHOTOS_PARENT)/photos-restoring; \
	if [ ! -d "$$backup" ]; then echo "Aucune sauvegarde n'attend dans $$backup : rien n'est changé." >&2; exit 1; fi; \
	trap 'code=$$?; rm -rf '"$$side"'; if [ $$code -ne 0 ]; then \
		echo "Restauration échouée : la sauvegarde reste dans '"$$backup"'." >&2; fi' EXIT; \
	if ! tail -n 20 "$$backup/database.sql" | grep -q '^-- PostgreSQL database dump complete'; then \
		echo "$$backup/database.sql est incomplet : rien n'est changé." >&2; exit 1; fi; \
	rm -rf "$$side"; mkdir "$$side"; tar -xpf "$$backup/photos.tar" -C "$$side"; \
	{ printf 'begin;\n%s\n' "$$SCHEMA_RESET"; cat "$$backup/database.sql"; printf '\ncommit;\n'; } | $(SAIL) exec -T pgsql sh -c \
		'psql -q --no-password -v ON_ERROR_STOP=1 -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -f -' > /dev/null; \
	if [ -d $(PHOTOS_PARENT)/photos ]; then mv $(PHOTOS_PARENT)/photos "$$side/replaced"; fi; \
	mv "$$side/photos" $(PHOTOS_PARENT)/photos; \
	rm -rf $(DATA_BACKUP)/restored; mv "$$backup" $(DATA_BACKUP)/restored; \
	echo "Base et photos restaurées. Le schéma est celui de la sauvegarde : make migrate applique les migrations plus récentes."

openspec: ## Lance la CLI OpenSpec épinglée ; ARGS="list", ARGS="validate --all"…
	$(PNPM) exec openspec $(ARGS)

##@ Développement

VITE_PROCESS := node_modules/.*(vp|vite\.js) dev
CDP_PORT ?= 9333
CHROME_CANDIDATES := "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome chromium chromium-browser

dev: ## Lance Vite avec rechargement à chaud dans le conteneur
	$(PNPM) run dev

dev-stop: ## Arrête Vite, supprime public/hot et ferme le navigateur de make browser
	@$(SAIL) exec laravel.test pkill -f '$(VITE_PROCESS)' || [ $$? -eq 1 ]
	@rm -f public/hot
	@$(MAKE) --no-print-directory browser-stop

browser: ## Lance un Chrome headless jetable sur l'hôte ; affiche BU_CDP_URL (CDP_PORT=9333, CHROME=binaire)
	@url="http://127.0.0.1:$(CDP_PORT)"; \
	if curl -fs --max-time 2 -o /dev/null "$$url/json/version"; then echo "BU_CDP_URL=$$url"; exit 0; fi; \
	pid="$$(cat reports/browser/chrome.pid 2>/dev/null)"; \
	if [ -n "$$pid" ] && ps -p "$$pid" -o comm= 2>/dev/null | grep -qiE 'chrom'; then \
		echo "Un Chrome de make browser tourne déjà (PID $$pid), sur un autre port ou sans répondre : make browser-stop s'il est à toi" >&2; exit 1; fi; \
	bin=""; \
	for candidate in $(if $(CHROME),"$(CHROME)") $(CHROME_CANDIDATES); do \
		if [ -x "$$candidate" ]; then bin="$$candidate"; break; fi; \
		if found="$$(command -v "$$candidate" 2>/dev/null)"; then bin="$$found"; break; fi; \
	done; \
	if [ -z "$$bin" ]; then echo "Chrome ou Chromium introuvable : régler CHROME=<chemin du binaire>" >&2; exit 1; fi; \
	mkdir -p reports/browser; \
	nohup "$$bin" --headless=new --remote-debugging-port=$(CDP_PORT) --user-data-dir=reports/browser/profile \
		--no-first-run --hide-scrollbars --window-size=1280,900 about:blank > reports/browser/chrome.log 2>&1 & \
	echo $$! > reports/browser/chrome.pid; \
	for _ in $$(seq 1 30); do \
		if curl -fs --max-time 1 -o /dev/null "$$url/json/version"; then echo "BU_CDP_URL=$$url"; exit 0; fi; \
		sleep 0.5; \
	done; \
	echo "Chrome ne répond pas sur $$url après 15 s ; voir reports/browser/chrome.log" >&2; \
	$(MAKE) --no-print-directory browser-stop; exit 1

browser-stop: ## Ferme le navigateur de make browser, sans toucher à Vite
	@if [ -f reports/browser/chrome.pid ]; then \
		pid="$$(cat reports/browser/chrome.pid)"; \
		alive() { [ -n "$$pid" ] && ps -p "$$pid" -o comm= 2>/dev/null | grep -qiE 'chrom'; }; \
		if alive; then \
			kill "$$pid"; \
			for _ in $$(seq 1 50); do alive || break; sleep 0.1; done; \
			if alive; then kill -KILL "$$pid"; fi; \
			echo "Navigateur $$pid arrêté"; fi; \
		rm -f reports/browser/chrome.pid; fi

build: ## Compile les assets ; supprime un public/hot périmé
	@if [ -f public/hot ]; then \
		if curl -fs --max-time 2 -o /dev/null "$$(cat public/hot)/@vite/client"; then \
			echo "Vite tourne : la page charge les assets du serveur de développement"; \
		else rm -f public/hot; echo "public/hot supprimé"; fi; fi
	$(PNPM) run build

wayfinder: ## Interne : génère les routes et actions Wayfinder
	$(ARTISAN) wayfinder:generate

##@ Qualité

lint: wayfinder ## Vérifie Pint et vp check (formatage, lint typé, types), sans rien modifier
	@status=0; \
	$(PHP) vendor/bin/pint --test || status=1; \
	$(PNPM) exec vp check || status=1; \
	exit $$status

format: wayfinder ## Reformate le PHP (Pint) et le TypeScript (vp check --fix)
	$(PHP) vendor/bin/pint
	$(PNPM) exec vp check --fix

analyse: ## Lance Larastan (PHPStan niveau 8)
	$(PHP) vendor/bin/phpstan analyse --no-progress --memory-limit=1G

duplicates: ## Cherche le code dupliqué avec jscpd (seuil 0)
	$(PNPM) exec jscpd

CHECK_STEPS := lint analyse duplicates test-backend test-frontend

check: ## Lance tous les contrôles en une passe ; logs dans reports/check/
	@mkdir -p reports/check; failed=""; \
	for step in $(CHECK_STEPS); do \
		if $(MAKE) --no-print-directory $$step > reports/check/$$step.log 2>&1; \
		then echo "✓ $$step"; else echo "✗ $$step → reports/check/$$step.log"; failed="$$failed $$step"; fi; \
	done; \
	for step in $$failed; do echo; echo "── $$step (fin du log)"; tail -n 40 reports/check/$$step.log; done; \
	test -z "$$failed"

##@ Tests

test-backend: ## Lance les tests Pest en parallèle ; FILES=chemins ou FILTER=motif : un seul processus ; SHARD=i/n ; JUNIT=chemin
	@if [ -n "$(SHARD)" ] && [ -n "$(FILES)$(FILTER)" ]; then \
		echo "SHARD ne se combine pas avec FILES ou FILTER" >&2; exit 2; fi
	$(PHP) vendor/bin/pest $(if $(FILES)$(FILTER),,--parallel) \
		$(FILES) $(if $(FILTER),--filter='$(FILTER)') \
		$(if $(SHARD),--shard=$(SHARD)) $(if $(JUNIT),--log-junit=$(JUNIT))

test-frontend: ## Lance les tests Vitest sous le fuseau America/Montreal ; FILES=chemins ; JUNIT=chemin
	$(PNPM) exec env LARAVEL_BYPASS_ENV_CHECK=1 vp test run $(FILES) \
		$(if $(JUNIT),--reporter=default --reporter=junit --outputFile.junit=$(JUNIT))

test: test-backend test-frontend ## Lance les tests backend puis frontend

arch-test: ## Lance seulement les tests d'architecture
	$(PHP) vendor/bin/pest --testsuite=Arch

update-shards: ## Recalcule la répartition des partitions (tests/.pest/shards.json)
	$(PHP) vendor/bin/pest --parallel --update-shards

##@ Image de production

# Lancées sur l'hôte, sans Sail : elles pilotent Docker lui-même (design D10).
IMAGE ?= golf-handicaps-laravel:local
SMOKE_PORT ?= 8080
SMOKE_COMPOSE = SMOKE_IMAGE=$(IMAGE) SMOKE_PORT=$(SMOKE_PORT) docker compose \
	-f docker-compose.yml -f docker-compose.smoke.yml --env-file docker/smoke.env

image: ## Construit l'image de production locale (IMAGE=golf-handicaps-laravel:local, GIT_COMMIT=sha)
	docker build --build-arg GIT_COMMIT=$(GIT_COMMIT) -t $(IMAGE) .

image-smoke: ## Lance la stack de production sur l'image locale, attend l'état sain, vérifie /up et /login, puis la retire
	@status=0; \
	$(SMOKE_COMPOSE) up --wait --wait-timeout 300 || status=1; \
	if [ $$status -eq 0 ]; then \
		for path in /up /login; do \
			code="$$(curl -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:$(SMOKE_PORT)$$path")"; \
			echo "GET $$path : $$code"; \
			[ "$$code" = 200 ] || status=1; \
		done; \
	fi; \
	if [ $$status -ne 0 ]; then $(SMOKE_COMPOSE) ps -a; $(SMOKE_COMPOSE) logs --no-color; fi; \
	$(SMOKE_COMPOSE) down -v; \
	exit $$status

# Règle de publication de la CI (design D9) ; VERSION_FILE ne sert qu'aux tests.
# Exportées : la recette les lit en variables du shell, jamais collées dans le script.
VERSION_FILE ?= version.txt
export REF SHA VERSION_FILE

image-tags: ## Affiche les tags d'image à publier pour REF et SHA (main, ou vX.Y.Z conforme à version.txt)
	@if ! printf '%s' "$$SHA" | grep -qxE '[0-9a-f]{40}'; then \
		echo "SHA doit être le sha complet du commit (40 caractères hexadécimaux), reçu : $$SHA" >&2; exit 1; fi; \
	case "$$REF" in \
		refs/heads/main) echo "main $$SHA" ;; \
		refs/tags/v*) \
			tag="$${REF#refs/tags/}"; \
			version="$$(tr -d '[:space:]' < "$$VERSION_FILE")" || exit 1; \
			if [ "$${tag#v}" != "$$version" ]; then \
				echo "Le tag $$tag annonce la version $${tag#v}, mais version.txt contient $$version : rien n'est publié." >&2; \
				exit 1; fi; \
			echo "$$tag latest $$SHA" ;; \
		*) echo "La ref $$REF ne publie pas d'image : seuls refs/heads/main et refs/tags/vX.Y.Z publient." >&2; exit 1 ;; \
	esac

##@ Performance

# Mesure en lecture seule (design D2 d'optimize-performance) : un POST /login, puis des GET.
# Le code d'accès passe de l'hôte au conteneur par le nom de la variable seulement (exec -e
# PERF_PASSCODE) : sa valeur n'apparaît ni dans la commande affichée ni dans un fichier.
RUNS ?= 20
PERF_PROBE := $(if $(RUN),$(SAIL) exec $$([ -t 0 ] || echo -T) -u sail -e PERF_PASSCODE laravel.test php artisan,php artisan)

perf-probe: ## Mesure une adresse en lecture seule (URL=https://…, RUNS=20) ; code lu dans PERF_PASSCODE ou demandé
	@if [ -z "$(URL)" ]; then echo "URL manquante : make perf-probe URL=https://golf.emmanuelpaul.com" >&2; exit 2; fi
	$(PERF_PROBE) golf:perf-probe '$(URL)' --runs=$(RUNS)

##@ Pipeline de travail

define REQUIRE_NODE
@node -e 'process.exit(process.features.typescript ? 0 : 1)' \
	|| { echo "Node 22.18 ou plus récent est requis sur l'hôte, trouvé : $$(node -v)" >&2; exit 1; }
endef

# Sur l'hôte, sans Sail : le script pilote Docker, claude et gh (design D2 d'ai-pipeline).
# $(value …) garde le texte tel quel : sans lui, make développerait un « $(date) » de l'idée.
# unexport : make développe aussi, et exécuterait, les variables reçues en ligne de commande.
# PIPELINE_UNATTENDED appartient à la factory : ici, le pipeline pose ses questions.
unexport IDEA CHANGE TYPE ISSUE PIPELINE_UNATTENDED
pipeline: export PIPELINE_IDEA = $(value IDEA)
pipeline: export PIPELINE_CHANGE = $(value CHANGE)
pipeline: export PIPELINE_TYPE = $(value TYPE)
pipeline: export PIPELINE_ISSUE = $(value ISSUE)
pipeline: ## Mène un changement jusqu'à sa pull request ; IDEA="texte", ISSUE=88, ou CHANGE=nom (TYPE=feat), qui reprend aussi
	$(REQUIRE_NODE)
	@node .sandcastle/main.ts

factory: ## Mène chaque issue étiquetée factory jusqu'à sa fusion, une à la fois (ADR 0021) ; reprend aussi
	$(REQUIRE_NODE)
	@node .sandcastle/factory-main.ts

##@ Git et CI

FROM ?= origin/main
TO ?= HEAD
DOCS_PATHS := ^([^/]+\.md|version\.txt|docs/.+|openspec/.+|\.ai/guidelines/.+)$$

commitlint: ## Vérifie les messages de commit de FROM...TO (défauts : origin/main, HEAD)
	$(PNPM) exec commitlint --from $(FROM) --to $(TO)

changed-code: ## Affiche true si FROM...TO touche autre chose que la documentation
	@files="$$(git -c core.quotePath=false diff --name-only --no-renames $(FROM)...$(TO))" || exit 1; \
	if [ -z "$$files" ] || printf '%s' "$$files" | grep -qvE '$(DOCS_PATHS)'; then echo true; else echo false; fi
