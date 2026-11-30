// Where each place sits on the maps of public/maps (generated from Natural Earth with d3-geo, ISC): the seat of each
// governorate on tunisia-base.svg (Mercator, 420 x 640) and the middle of each country on world-base.svg (Natural
// Earth projection, 960 x 470). Keys are the slugs job-api gives cities and countries.

export const TUNISIA = { w: 420, h: 640, src: '/maps/tunisia-base.svg' }
export const WORLD = { w: 960, h: 470, src: '/maps/world-base.svg' }

export const GOVERNORATES: Record<string, [number, number]> = {
    tunis: [261, 67.8],
    ariana: [261.7, 62.6],
    'ben-arous': [264.5, 72.2],
    manouba: [255.5, 66.9],
    nabeul: [300.2, 98.3],
    zaghouan: [258.2, 102.7],
    bizerte: [239.4, 26.6],
    beja: [191.1, 73.9],
    jendouba: [163.1, 94],
    'le-kef': [158.2, 122.7],
    siliana: [204.4, 130.5],
    sousse: [293.2, 152.1],
    monastir: [306.5, 157.3],
    mahdia: [322.6, 180.5],
    sfax: [301.6, 245.6],
    kairouan: [255.5, 165],
    kasserine: [167.3, 208.8],
    'sidi-bouzid': [212.1, 220],
    gabes: [255.5, 318.4],
    medenine: [283.4, 363],
    tataouine: [279.9, 398.1],
    gafsa: [163.1, 272.8],
    tozeur: [117.6, 315.1],
    kebili: [176.4, 333.6],
}

export const COUNTRIES: Record<string, [number, number]> = {
    tunisie: [501.7, 139.7],
    france: [485.2, 105.2],
    'etats-unis': [261.7, 126.1],
    canada: [277.3, 80.1],
    'royaume-uni': [474.3, 85.8],
    allemagne: [501.5, 93.1],
    espagne: [472, 122.5],
    portugal: [462.1, 124.5],
    italie: [506.9, 116],
    irlande: [463.4, 87.5],
    'pays-bas': [491.4, 89.8],
    belgique: [489.6, 94.2],
    suisse: [497.4, 104.6],
    suede: [511.1, 63.7],
    pologne: [520.2, 90.2],
    finlande: [529.7, 59.1],
    israel: [560.2, 147.2],
    inde: [666.5, 171.4],
    bresil: [352.9, 264.6],
    malaisie: [725, 223.3],
    singapour: [729.5, 231.2],
    'hong-kong': [748.1, 172.9],
    maroc: [460, 151.8],
    algerie: [486, 156.7],
    qatar: [599.4, 164.5],
    'emirats-arabes-unis': [606.8, 168.5],
    'arabie-saoudite': [584.4, 167.8],
}
