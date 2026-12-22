/**
 * Single source of truth for monitored global cities.
 * Used identically by the 3D AQI layer, sidebar cards, search, and nearest-city queries.
 * `priority`: higher values stay visible first during 2D screen-space label collision decluttering.
 */

export const CITIES = Object.freeze([
  // East & Southeast Asia
  { id: 'beijing', name: '北京', country: '中国', region: '东亚', lat: 39.9042, lon: 116.4074, baseAqi: 72, pm25: 22, pm10: 44, priority: 10 },
  { id: 'shanghai', name: '上海', country: '中国', region: '东亚', lat: 31.2304, lon: 121.4737, baseAqi: 64, pm25: 19, pm10: 36, priority: 8 },
  { id: 'guangzhou', name: '广州', country: '中国', region: '东亚', lat: 23.1291, lon: 113.2644, baseAqi: 58, pm25: 16, pm10: 30, priority: 6 },
  { id: 'chengdu', name: '成都', country: '中国', region: '东亚', lat: 30.5728, lon: 104.0668, baseAqi: 78, pm25: 26, pm10: 48, priority: 6 },
  { id: 'tokyo', name: '东京', country: '日本', region: '东亚', lat: 35.6762, lon: 139.6503, baseAqi: 31, pm25: 8, pm10: 15, priority: 10 },
  { id: 'osaka', name: '大阪', country: '日本', region: '东亚', lat: 34.6937, lon: 135.5023, baseAqi: 34, pm25: 9, pm10: 16, priority: 4 },
  { id: 'seoul', name: '首尔', country: '韩国', region: '东亚', lat: 37.5665, lon: 126.9780, baseAqi: 46, pm25: 13, pm10: 24, priority: 7 },
  { id: 'singapore', name: '新加坡', country: '新加坡', region: '东南亚', lat: 1.3521, lon: 103.8198, baseAqi: 29, pm25: 7, pm10: 14, priority: 9 },
  { id: 'bangkok', name: '曼谷', country: '泰国', region: '东南亚', lat: 13.7563, lon: 100.5018, baseAqi: 84, pm25: 28, pm10: 46, priority: 7 },
  { id: 'hanoi', name: '河内', country: '越南', region: '东南亚', lat: 21.0278, lon: 105.8342, baseAqi: 76, pm25: 24, pm10: 42, priority: 5 },
  { id: 'jakarta', name: '雅加达', country: '印度尼西亚', region: '东南亚', lat: -6.2088, lon: 106.8456, baseAqi: 96, pm25: 34, pm10: 55, priority: 8 },
  { id: 'manila', name: '马尼拉', country: '菲律宾', region: '东南亚', lat: 14.5995, lon: 120.9842, baseAqi: 66, pm25: 20, pm10: 34, priority: 5 },

  // South & Central Asia
  { id: 'delhi', name: '德里', country: '印度', region: '南亚', lat: 28.6139, lon: 77.2090, baseAqi: 168, pm25: 88, pm10: 145, priority: 10 },
  { id: 'mumbai', name: '孟买', country: '印度', region: '南亚', lat: 19.0760, lon: 72.8777, baseAqi: 112, pm25: 42, pm10: 78, priority: 7 },
  { id: 'almaty', name: '阿拉木图', country: '哈萨克斯坦', region: '中亚', lat: 43.2220, lon: 76.8512, baseAqi: 68, pm25: 21, pm10: 38, priority: 5 },
  { id: 'tashkent', name: '塔什干', country: '乌兹别克斯坦', region: '中亚', lat: 41.2995, lon: 69.2401, baseAqi: 74, pm25: 24, pm10: 44, priority: 5 },

  // Middle East
  { id: 'dubai', name: '迪拜', country: '阿联酋', region: '中东', lat: 25.2048, lon: 55.2708, baseAqi: 62, pm25: 19, pm10: 56, priority: 8 },
  { id: 'riyadh', name: '利雅得', country: '沙特阿拉伯', region: '中东', lat: 24.7136, lon: 46.6753, baseAqi: 78, pm25: 26, pm10: 68, priority: 6 },
  { id: 'tehran', name: '德黑兰', country: '伊朗', region: '中东', lat: 35.6892, lon: 51.3890, baseAqi: 104, pm25: 38, pm10: 70, priority: 6 },
  { id: 'istanbul', name: '伊斯坦布尔', country: '土耳其', region: '欧亚', lat: 41.0082, lon: 28.9784, baseAqi: 54, pm25: 15, pm10: 28, priority: 7 },

  // Europe
  { id: 'london', name: '伦敦', country: '英国', region: '欧洲', lat: 51.5074, lon: -0.1278, baseAqi: 36, pm25: 9, pm10: 16, priority: 10 },
  { id: 'paris', name: '巴黎', country: '法国', region: '欧洲', lat: 48.8566, lon: 2.3522, baseAqi: 42, pm25: 11, pm10: 20, priority: 8 },
  { id: 'berlin', name: '柏林', country: '德国', region: '欧洲', lat: 52.5200, lon: 13.4050, baseAqi: 34, pm25: 9, pm10: 16, priority: 7 },
  { id: 'madrid', name: '马德里', country: '西班牙', region: '欧洲', lat: 40.4168, lon: -3.7038, baseAqi: 44, pm25: 12, pm10: 22, priority: 7 },
  { id: 'amsterdam', name: '阿姆斯特丹', country: '荷兰', region: '欧洲', lat: 52.3676, lon: 4.9041, baseAqi: 38, pm25: 10, pm10: 17, priority: 5 },
  { id: 'brussels', name: '布鲁塞尔', country: '比利时', region: '欧洲', lat: 50.8503, lon: 4.3517, baseAqi: 40, pm25: 10, pm10: 18, priority: 4 },
  { id: 'warsaw', name: '华沙', country: '波兰', region: '欧洲', lat: 52.2297, lon: 21.0122, baseAqi: 48, pm25: 14, pm10: 24, priority: 5 },
  { id: 'helsinki', name: '赫尔辛基', country: '芬兰', region: '欧洲', lat: 60.1699, lon: 24.9384, baseAqi: 18, pm25: 4, pm10: 8, priority: 6 },
  { id: 'copenhagen', name: '哥本哈根', country: '丹麦', region: '欧洲', lat: 55.6761, lon: 12.5683, baseAqi: 24, pm25: 6, pm10: 11, priority: 4 },
  { id: 'reykjavik', name: '雷克雅未克', country: '冰岛', region: '欧洲', lat: 64.1466, lon: -21.9426, baseAqi: 12, pm25: 3, pm10: 6, priority: 7 },
  { id: 'moscow', name: '莫斯科', country: '俄罗斯', region: '欧洲', lat: 55.7558, lon: 37.6173, baseAqi: 44, pm25: 12, pm10: 21, priority: 8 },

  // North America
  { id: 'new-york', name: '纽约', country: '美国', region: '北美', lat: 40.7128, lon: -74.0060, baseAqi: 42, pm25: 11, pm10: 20, priority: 10 },
  { id: 'los-angeles', name: '洛杉矶', country: '美国', region: '北美', lat: 34.0522, lon: -118.2437, baseAqi: 60, pm25: 17, pm10: 32, priority: 9 },
  { id: 'san-francisco', name: '旧金山', country: '美国', region: '北美', lat: 37.7749, lon: -122.4194, baseAqi: 36, pm25: 9, pm10: 16, priority: 7 },
  { id: 'boston', name: '波士顿', country: '美国', region: '北美', lat: 42.3601, lon: -71.0589, baseAqi: 34, pm25: 8, pm10: 15, priority: 5 },
  { id: 'toronto', name: '多伦多', country: '加拿大', region: '北美', lat: 43.6532, lon: -79.3832, baseAqi: 32, pm25: 8, pm10: 14, priority: 7 },
  { id: 'vancouver', name: '温哥华', country: '加拿大', region: '北美', lat: 49.2827, lon: -123.1207, baseAqi: 24, pm25: 6, pm10: 10, priority: 7 },
  { id: 'mexico-city', name: '墨西哥城', country: '墨西哥', region: '北美', lat: 19.4326, lon: -99.1332, baseAqi: 86, pm25: 29, pm10: 52, priority: 8 },
  { id: 'santo-domingo', name: '圣多明各', country: '多米尼加', region: '加勒比', lat: 18.4861, lon: -69.9312, baseAqi: 44, pm25: 12, pm10: 21, priority: 5 },

  // South America
  { id: 'sao-paulo', name: '圣保罗', country: '巴西', region: '南美', lat: -23.5505, lon: -46.6333, baseAqi: 58, pm25: 16, pm10: 30, priority: 10 },
  { id: 'rio-de-janeiro', name: '里约热内卢', country: '巴西', region: '南美', lat: -22.9068, lon: -43.1729, baseAqi: 52, pm25: 14, pm10: 26, priority: 6 },
  { id: 'buenos-aires', name: '布宜诺斯艾利斯', country: '阿根廷', region: '南美', lat: -34.6037, lon: -58.3816, baseAqi: 38, pm25: 10, pm10: 18, priority: 8 },
  { id: 'santiago', name: '圣地亚哥', country: '智利', region: '南美', lat: -33.4489, lon: -70.6693, baseAqi: 72, pm25: 23, pm10: 42, priority: 7 },
  { id: 'lima', name: '利马', country: '秘鲁', region: '南美', lat: -12.0464, lon: -77.0428, baseAqi: 62, pm25: 18, pm10: 34, priority: 7 },

  // Africa
  { id: 'cairo', name: '开罗', country: '埃及', region: '非洲', lat: 30.0444, lon: 31.2357, baseAqi: 92, pm25: 32, pm10: 66, priority: 10 },
  { id: 'lagos', name: '拉各斯', country: '尼日利亚', region: '非洲', lat: 6.5244, lon: 3.3792, baseAqi: 84, pm25: 28, pm10: 54, priority: 8 },
  { id: 'nairobi', name: '内罗毕', country: '肯尼亚', region: '非洲', lat: -1.2921, lon: 36.8219, baseAqi: 56, pm25: 16, pm10: 30, priority: 8 },
  { id: 'johannesburg', name: '约翰内斯堡', country: '南非', region: '非洲', lat: -26.2041, lon: 28.0473, baseAqi: 52, pm25: 15, pm10: 28, priority: 7 },
  { id: 'cape-town', name: '开普敦', country: '南非', region: '非洲', lat: -33.9249, lon: 18.4241, baseAqi: 28, pm25: 7, pm10: 14, priority: 8 },
  { id: 'casablanca', name: '卡萨布兰卡', country: '摩洛哥', region: '非洲', lat: 33.5731, lon: -7.5898, baseAqi: 48, pm25: 13, pm10: 26, priority: 6 },

  // Oceania
  { id: 'sydney', name: '悉尼', country: '澳大利亚', region: '大洋洲', lat: -33.8688, lon: 151.2093, baseAqi: 22, pm25: 5, pm10: 10, priority: 10 },
  { id: 'melbourne', name: '墨尔本', country: '澳大利亚', region: '大洋洲', lat: -37.8136, lon: 144.9631, baseAqi: 24, pm25: 6, pm10: 11, priority: 6 },
  { id: 'perth', name: '珀斯', country: '澳大利亚', region: '大洋洲', lat: -31.9505, lon: 115.8605, baseAqi: 20, pm25: 5, pm10: 9, priority: 7 },
  { id: 'auckland', name: '奥克兰', country: '新西兰', region: '大洋洲', lat: -36.8485, lon: 174.7633, baseAqi: 18, pm25: 4, pm10: 8, priority: 7 },
  { id: 'wellington', name: '惠灵顿', country: '新西兰', region: '大洋洲', lat: -41.2866, lon: 174.7756, baseAqi: 16, pm25: 4, pm10: 7, priority: 5 },
]);

export const CITY_BY_ID = new Map(CITIES.map((city) => [city.id, city]));
