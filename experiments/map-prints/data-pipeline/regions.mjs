// GeoNames numbers Canadian provinces and Australian states; everyone else uses letters.
const CA = { '01': 'AB', '02': 'BC', '03': 'MB', '04': 'NB', '05': 'NL', '07': 'NS', '08': 'ON', '09': 'PE', '10': 'QC', '11': 'SK', '12': 'YT', '13': 'NT', '14': 'NU' }, AU = { '01': 'ACT', '02': 'NSW', '03': 'NT', '04': 'QLD', '05': 'SA', '06': 'TAS', '07': 'VIC', '08': 'WA' };
export const region = c => (c.country === 'US' || c.country === 'GB' ? c.adminCode : c.country === 'CA' ? CA[c.adminCode] : c.country === 'AU' ? AU[c.adminCode] : '') ?? '';
