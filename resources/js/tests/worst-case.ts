// The worst real values the pages must withstand (design D9): look-alike first
// names, names and courses too long for their column, courses and aliases
// without a space, capitals with an accent or a cedilla. Hand-written literals
// within the limits of the server: 50 characters for a name or an alias, 100
// for a course or tees, 200 for the place of an SGT course.

export const JEAN_FRANCOIS = 'Jean-François';
export const JEAN_PHILIPPE = 'Jean-Philippe';
export const JEAN_FRANCOIS_LONG = 'Jean-François Beauchemin-Lévesque';
export const PAPADIMITRAKOPOULOS = 'Papadimitrakopoulos-Konstantinidis';
export const MAXIMILIEN = 'Maximilien Deschênes-Charbonneau de la Durantaye';
export const JO = 'Jo';
export const ELOISE = 'Éloïse';
export const ZOE = 'Zoé';
export const FRANCOISE = 'Françoise';

export const NATIONAL_COURSE =
    'THE NATIONAL GOLF LINKS OF AMERICA - CHAMPIONSHIP COURSE';
export const LLANFAIR_COURSE = 'LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL';

export const LLANFAIR_PLACE =
    'Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales';
export const LONG_TEE = 'Championship/Tournament Men Combo Blue-White';

export const LONG_ALIAS = 'PAPADIMITRAKOPOULOSKONSTANTINIDISVERYLONGHANDLE';
