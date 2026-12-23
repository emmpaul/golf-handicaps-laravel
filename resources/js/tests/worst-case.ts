// The worst real values the pages must withstand (design D9): look-alike first
// names, names and courses too long for their column, courses and aliases
// without a space. Hand-written literals within the limits of the server: 50
// characters for a name or an alias, 100 for a course.

export const JEAN_FRANCOIS = 'Jean-François';
export const JEAN_PHILIPPE = 'Jean-Philippe';
export const JEAN_FRANCOIS_LONG = 'Jean-François Beauchemin-Lévesque';
export const PAPADIMITRAKOPOULOS = 'Papadimitrakopoulos-Konstantinidis';
export const MAXIMILIEN = 'Maximilien Deschênes-Charbonneau de la Durantaye';
export const JO = 'Jo';

export const NATIONAL_COURSE =
    'THE NATIONAL GOLF LINKS OF AMERICA - CHAMPIONSHIP COURSE';
export const LLANFAIR_COURSE = 'LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL';

export const LONG_ALIAS = 'PAPADIMITRAKOPOULOSKONSTANTINIDISVERYLONGHANDLE';
