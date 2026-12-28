<?php

namespace App\Http\Controllers;

use App\Domain\Imports\Actions\SaveImportCorrection;
use App\Domain\Imports\Exceptions\ImportAlreadySaved;
use App\Domain\Imports\Exceptions\ImportBeingRead;
use App\Http\Requests\ImportCorrectionRequest;
use App\Models\Import;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;

class ImportCorrectionController extends Controller
{
    /**
     * Keep the correction sent by the autosave: 204, or 409 with the reason of the refusal for
     * an import being read or already saved. An import deleted after the route loaded it answers
     * the same 404 as an unknown one, which missing() gives.
     */
    public function __invoke(ImportCorrectionRequest $request, Import $import, SaveImportCorrection $saveCorrection): Response|JsonResponse
    {
        try {
            $saveCorrection->handle($import, $request->card());
        } catch (ImportAlreadySaved|ImportBeingRead $refusal) {
            return response()->json(['error' => $refusal->getMessage()], 409);
        } catch (ModelNotFoundException) {
            return response()->json(['error' => 'Import introuvable'], 404);
        }

        return response()->noContent();
    }
}
