/**
 * 豆包 TTS 音色配置（统一版本）
 * 所有模块共用此配置
 */

// 音色分类
const SPEAKER_CATEGORIES = {
  female: '女声',
  male: '男声',
  special: '特色音色',
};

// 完整音色列表
const SPEAKERS = {
  // ========== 女声 ==========
  '温柔桃子': 'zh_female_wenroutaozi_uranus_bigtts',
  '温柔桃子经典': 'zh_female_wenroutaozi_v2_mars_bigtts',
  '知性小棠': 'zh_female_wenroutaozi_mars_bigtts',
  '阳光甜妹': 'zh_female_xiaohe_conversation_wvae_bigtts',
  '邻家女孩': 'zh_female_f261_conversation_wvae_bigtts',
  '魅力苏菲': 'zh_female_sophie_conversation_wvae_bigtts',
  '撒娇学妹': 'zh_female_yuanqinvyou_wvae_bigtts',
  '文静毛毛': 'zh_female_maomao_conversation_wvae_bigtts',
  '北京大妞': 'zh_female_beijingdaniu_mars_bigtts',
  '清甜瑶瑶': 'zh_female_F466_mars_bigtts',
  '活泼可昕': 'zh_female_F765_mars_bigtts',
  '甜美小雪': 'ICL_6acf86286e24',
  '清冷阿梦': 'ICL_16cd9a58768e',

  // ========== 男声 ==========
  '磁性俊宇': 'zh_male_nuanxinshizhe_mars_bigtts',
  '邻家男孩': 'zh_male_linjiananhai_moon_bigtts',
  '悠悠君子': 'zh_male_M100_conversation_wvae_bigtts',
  '温暖阿虎': 'zh_male_ahu_conversation_wvae_bigtts',
  '少年梓辛': 'zh_male_m286_conversation_wvae_bigtts',
  '阳光阿辰': 'zh_male_qingyiyuxuan_mars_bigtts',
  '傲娇霸总': 'zh_male_aojiaobazong_wvae_bigtts',
  '温柔子言': 'zh_male_cheng_mars_bigtts',
  '率性阿哲': 'zh_male_litiebanzi_mars_bigtts',
  '深夜播客': 'zh_male_shenyeboke_wvae_bigtts',
  '东方浩然': 'zh_male_dongfanghaoran_moon_bigtts',
  '清爽男大': 'zh_male_junlangxize_mars_bigtts',
  '渊博小叔': 'zh_male_m219_conversation_wvae_bigtts',

  // ========== 特色音色 (ICL) ==========
  '腹黑霸总': 'ICL_c021bc19bf92',
  '冷酷霸总': 'ICL_e0b9b93ee322',
  '霸道总裁': 'ICL_d4d40acd33dd',
  '温柔陆辰': 'ICL_df4fc4d1ce4b',
  '病娇少爷': 'ICL_72afa6c5dc07',
  '清朗宇澄': 'ICL_9b3bc6941076',
  '奶音俊少': 'ICL_932b3f52bf3d',
  '沉稳皓轩': 'ICL_5a413fbc14fc',
  '温柔俊彦': 'ICL_0ce6ef379e73',
  '青涩沐阳': 'ICL_afedffe4586c',
  '睿语舟舟': 'ICL_4ce34d3f60f4',
  '随性先生': 'ICL_b718c1050dd1',
  '俊朗男友': 'ICL_1eed9233299f',
  '奶酷小宇': 'ICL_b22cd40ccd3e',
  '暖阳阿晨': 'ICL_7a33516fe388',
  '低音小北': 'ICL_989e59f0082a',
  '男闺蜜俊熙': 'ICL_7ba54f5a883e',
  '深情霸总': 'ICL_6e69deb80ce5',
};

// 按分类整理
const SPEAKERS_BY_CATEGORY = {
  female: [
    '温柔桃子', '温柔桃子经典', '知性小棠', '阳光甜妹',
    '邻家女孩', '魅力苏菲', '撒娇学妹', '文静毛毛',
    '北京大妞', '清甜瑶瑶', '活泼可昕', '甜美小雪', '清冷阿梦'
  ],
  male: [
    '磁性俊宇', '邻家男孩', '悠悠君子', '温暖阿虎',
    '少年梓辛', '阳光阿辰', '傲娇霸总', '温柔子言',
    '率性阿哲', '深夜播客', '东方浩然', '清爽男大', '渊博小叔'
  ],
  special: [
    '腹黑霸总', '冷酷霸总', '霸道总裁', '温柔陆辰',
    '病娇少爷', '清朗宇澄', '奶音俊少', '沉稳皓轩',
    '温柔俊彦', '青涩沐阳', '睿语舟舟', '随性先生',
    '俊朗男友', '奶酷小宇', '暖阳阿晨', '低音小北',
    '男闺蜜俊熙', '深情霸总'
  ],
};

const DEFAULT_SPEAKER = 'zh_female_wenroutaozi_uranus_bigtts';
const DEFAULT_SPEAKER_NAME = '温柔桃子';

/**
 * 获取音色 ID
 */
function getSpeakerId(name) {
  if (!name) return DEFAULT_SPEAKER;
  if (SPEAKERS[name]) return SPEAKERS[name];
  if (Object.values(SPEAKERS).includes(name)) return name;
  return DEFAULT_SPEAKER;
}

/**
 * 获取所有音色名称
 */
function getSpeakerList() {
  return Object.keys(SPEAKERS);
}

/**
 * 获取分类音色列表
 */
function getSpeakersByCategory(category) {
  return SPEAKERS_BY_CATEGORY[category] || [];
}

/**
 * 打印音色列表（格式化输出）
 */
function printSpeakerList() {
  console.log('\n🎤 可用音色列表\n');
  
  console.log('【女声】');
  SPEAKERS_BY_CATEGORY.female.forEach(name => {
    const isDefault = name === DEFAULT_SPEAKER_NAME ? ' (默认)' : '';
    console.log(`  ${name}${isDefault}`);
  });
  
  console.log('\n【男声】');
  SPEAKERS_BY_CATEGORY.male.forEach(name => {
    console.log(`  ${name}`);
  });
  
  console.log('\n【特色音色】');
  SPEAKERS_BY_CATEGORY.special.forEach(name => {
    console.log(`  ${name}`);
  });
  
  console.log(`\n共 ${Object.keys(SPEAKERS).length} 个音色\n`);
}

module.exports = {
  SPEAKERS,
  SPEAKER_CATEGORIES,
  SPEAKERS_BY_CATEGORY,
  DEFAULT_SPEAKER,
  DEFAULT_SPEAKER_NAME,
  getSpeakerId,
  getSpeakerList,
  getSpeakersByCategory,
  printSpeakerList,
};
