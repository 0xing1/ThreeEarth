/**
 * Curated demonstration briefings for the News / Briefings layer.
 * Explicitly surfaced in the UI as 演示数据 (demo), linking to real authoritative organizations.
 */

export const DEMO_NEWS = Object.freeze([
  { id: 'n-beijing', city: '北京', lat: 39.90, lon: 116.40, country: '中国', tag: '气候', title: '华北出现强对流天气预警升级', desc: '多地发布雷暴与短时强降雨预警，交通与户外作业需提前避险。', source: '气象公报示例', url: 'https://www.wmo.int/' },
  { id: 'n-shanghai', city: '上海', lat: 31.23, lon: 121.47, country: '中国', tag: '经济', title: '长三角港口群维持高位运行', desc: '集装箱智能调度与多式联运衔接效率保持稳定。', source: '港航简报示例', url: 'https://unctad.org/' },
  { id: 'n-tokyo', city: '东京', lat: 35.69, lon: 139.69, country: '日本', tag: '地震', title: '近海地震后铁路短时限速巡检', desc: '震后按应急预案排查基础设施与轨道供电节点，运行逐步恢复。', source: '地震速报示例', url: 'https://www.usgs.gov/' },
  { id: 'n-seoul', city: '首尔', lat: 37.56, lon: 126.97, country: '韩国', tag: '科技', title: '东亚芯片供应链发布季度展望', desc: '行业监测预计下季度高端制程产能利用率保持高位。', source: '产业快讯示例', url: 'https://www.oecd.org/' },
  { id: 'n-singapore', city: '新加坡', lat: 1.35, lon: 103.82, country: '新加坡', tag: '能源', title: '区域港口推进绿色航运走廊试点', desc: '多港联合测试低碳燃料补给与数字化能耗核算方案。', source: '航运通告示例', url: 'https://www.imo.org/' },
  { id: 'n-delhi', city: '德里', lat: 28.61, lon: 77.21, country: '印度', tag: '公共卫生', title: '高温季公共卫生响应级别上调', desc: '医院启动热相关疾病分级接诊，社区开放临时避暑点。', source: '卫生简报示例', url: 'https://www.who.int/' },
  { id: 'n-jakarta', city: '雅加达', lat: -6.21, lon: 106.85, country: '印度尼西亚', tag: '气候', title: '沿海城市排水系统进入汛前联调', desc: '重点河段完成清淤与泵站压力测试，降低强降雨内涝风险。', source: '城市治理示例', url: 'https://www.unhabitat.org/' },
  { id: 'n-bangkok', city: '曼谷', lat: 13.75, lon: 100.50, country: '泰国', tag: '气候', title: '湄南河流域防洪闸门进入联调', desc: '区域水位监测站与城市排涝调度同步完成演练。', source: '水文简报示例', url: 'https://www.wmo.int/' },
  { id: 'n-london', city: '伦敦', lat: 51.51, lon: -0.13, country: '英国', tag: '能源', title: '欧洲多国电网灵活性交易量上升', desc: '新型储能与需求侧响应协同参与调峰，峰谷价差进一步收窄。', source: '能源市场示例', url: 'https://www.iea.org/' },
  { id: 'n-paris', city: '巴黎', lat: 48.85, lon: 2.35, country: '法国', tag: '气候', title: '城市低排放区扩容进入实施阶段', desc: '核心区新增交通排放约束，轨道与微循环公交运力同步提升。', source: '城市政策示例', url: 'https://www.unep.org/' },
  { id: 'n-berlin', city: '柏林', lat: 52.52, lon: 13.40, country: '德国', tag: '经济', title: '工业数字化能效改造清单发布', desc: '聚焦中小制造企业能耗监测与自动化产线升级。', source: '经贸公报示例', url: 'https://www.worldbank.org/' },
  { id: 'n-madrid', city: '马德里', lat: 40.42, lon: -3.70, country: '西班牙', tag: '能源', title: '太阳能并网容量刷新季度纪录', desc: '电网储能部署同步提速，日间出力曲线更趋平稳。', source: '可再生能源示例', url: 'https://www.iea.org/' },
  { id: 'n-new-york', city: '纽约', lat: 40.71, lon: -74.01, country: '美国', tag: '气候', title: '沿海风暴演练覆盖多州应急系统', desc: '重点检验跨州预警联动、电力抢修与避险转运流程。', source: '应急通报示例', url: 'https://www.noaa.gov/' },
  { id: 'n-los-angeles', city: '洛杉矶', lat: 34.05, lon: -118.24, country: '美国', tag: '气候', title: '山麓社区防火隔离带扩容', desc: '重点区域完成枯枝清理、水压复核与疏散路线更新。', source: '灾防简报示例', url: 'https://www.usgs.gov/' },
  { id: 'n-san-francisco', city: '旧金山', lat: 37.77, lon: -122.42, country: '美国', tag: '地震', title: '海湾地区地震韧性加固工程推进', desc: '跨海桥梁与轨交枢纽完成最新一轮抗震评估。', source: '抗震通告示例', url: 'https://www.usgs.gov/' },
  { id: 'n-toronto', city: '多伦多', lat: 43.65, lon: -79.38, country: '加拿大', tag: '公共卫生', title: '北美城市热浪应对预案升级', desc: '避暑中心扩容，户外工地执行高温时段分时作业制度。', source: '联合简报示例', url: 'https://www.who.int/' },
  { id: 'n-mexico-city', city: '墨西哥城', lat: 19.43, lon: -99.13, country: '墨西哥', tag: '公共卫生', title: '高海拔城区空气质量联防启动', desc: '跨区共享监测站实测数据，优化重污染天气分级响应。', source: '环保通报示例', url: 'https://www.who.int/' },
  { id: 'n-sao-paulo', city: '圣保罗', lat: -23.55, lon: -46.63, country: '巴西', tag: '气候', title: '雨林火点监测周报显示局地波动', desc: '卫星遥感与地面巡护联合复核，高风险林区加密巡检。', source: '遥感简报示例', url: 'https://firms.modaps.eosdis.nasa.gov/' },
  { id: 'n-santiago', city: '圣地亚哥', lat: -33.45, lon: -70.67, country: '智利', tag: '地震', title: '安第斯山区地震监测网升级', desc: '新增高灵敏宽频带台站，缩短微震与强震预警响应时间。', source: '监测公报示例', url: 'https://www.usgs.gov/' },
  { id: 'n-cairo', city: '开罗', lat: 30.04, lon: 31.24, country: '埃及', tag: '公共卫生', title: '高温季饮用水调峰方案执行', desc: '提升关键片区供水储备与应急调度能力，保障医疗与社区需求。', source: '民生通告示例', url: 'https://www.who.int/' },
  { id: 'n-lagos', city: '拉各斯', lat: 6.52, lon: 3.38, country: '尼日利亚', tag: '气候', title: '沿海洪涝应急物资完成预置', desc: '重点社区布设移动泵车与急救包，缩短极端降雨响应耗时。', source: '减灾简报示例', url: 'https://www.undrr.org/' },
  { id: 'n-nairobi', city: '内罗毕', lat: -1.29, lon: 36.82, country: '肯尼亚', tag: '公共卫生', title: '东非跨境疾病监测平台扩容', desc: '统一实验室上报接口，提高区域异常病例预警时效。', source: '协作公报示例', url: 'https://www.who.int/' },
  { id: 'n-cape-town', city: '开普敦', lat: -33.92, lon: 18.42, country: '南非', tag: '气候', title: '海岸海平面与风暴潮监测加密', desc: '新增多座潮位站并与市政应急调度平台实现直连。', source: '海岸简报示例', url: 'https://www.ipcc.ch/' },
  { id: 'n-sydney', city: '悉尼', lat: -33.87, lon: 151.21, country: '澳大利亚', tag: '能源', title: '网格级电池储能项目并网扩容', desc: '增强晚高峰调峰与新能源消纳能力，提升电网运行裕度。', source: '电力公告示例', url: 'https://www.iea.org/' },
  { id: 'n-wellington', city: '惠灵顿', lat: -41.29, lon: 174.78, country: '新西兰', tag: '地震', title: '海岸防灾通信与海啸预警测试', desc: '应急广播、社区疏散路径与卫星备份链路完成联合检验。', source: '防灾通报示例', url: 'https://www.geonet.org.nz/' },
  { id: 'n-dubai', city: '迪拜', lat: 25.20, lon: 55.27, country: '阿联酋', tag: '科技', title: '海湾智慧港口自动调度升级', desc: '优化泊位分配与低碳岸电管理，降低待港排放。', source: '港口科技示例', url: 'https://www.imo.org/' },
  { id: 'n-reykjavik', city: '雷克雅未克', lat: 64.15, lon: -21.94, country: '冰岛', tag: '能源', title: '地热区域供暖管网进入扩容周期', desc: '新增片区接入零碳地热网络，进一步降低冬季能耗强度。', source: '地热简报示例', url: 'https://www.iea.org/' },
  { id: 'n-almaty', city: '阿拉木图', lat: 43.22, lon: 76.85, country: '哈萨克斯坦', tag: '经济', title: '中亚交通走廊推进数字口岸试点', desc: '货运通关数据互通与轨道衔接效率进一步提升。', source: '物流简报示例', url: 'https://unctad.org/' },
  { id: 'n-lima', city: '利马', lat: -12.05, lon: -77.04, country: '秘鲁', tag: '气候', title: '沿岸渔港发布异常涌浪提示', desc: '建议小型作业船只调整出港窗口并加强锚地巡查。', source: '海洋预警示例', url: 'https://www.noaa.gov/' },
  { id: 'n-helsinki', city: '赫尔辛基', lat: 60.17, lon: 24.94, country: '芬兰', tag: '科技', title: '北欧低碳供热数字孪生试点扩展', desc: '结合热泵预测与气象模型，优化城市级能源调度策略。', source: '气候科技示例', url: 'https://www.iea.org/' },
]);
