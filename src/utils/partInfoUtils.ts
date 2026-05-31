import type { PartInfo } from '@/types/simulation';

const defaultPartInfoMap: Record<string, Omit<PartInfo, 'partId'>> = {
  'motor-base': {
    specifications: { '承载能力': '500kg', '安装方式': '地脚螺栓', '表面处理': '发黑处理' },
    usage: '电机安装基座，提供稳定支撑和定位',
    category: '结构件',
    manufacturer: '华东精密机械',
    modelNumber: 'MB-300A',
    weight: '12.5kg',
    dimensions: '300×50×200mm',
    material: 'HT250灰铸铁',
    notes: '安装前需检查水平度，误差不超过0.05mm/m',
  },
  'motor-body': {
    specifications: { '防护等级': 'IP55', '冷却方式': 'IC411', '绝缘等级': 'F级' },
    usage: '电机主体壳体，容纳定子绕组和转子组件',
    category: '壳体件',
    manufacturer: '中德电机集团',
    modelNumber: 'MC-180B',
    weight: '28.3kg',
    dimensions: 'Ø200×250mm',
    material: 'ZL104铝合金铸件',
    notes: '拆装时注意保护散热片，避免变形',
  },
  'front-cover': {
    specifications: { '密封类型': '油封', '轴承室精度': 'IT6', '配合方式': '过渡配合' },
    usage: '前端盖，支撑前轴承并密封电机前部',
    category: '端盖件',
    manufacturer: '精密轴承配件厂',
    modelNumber: 'FC-110A',
    weight: '3.2kg',
    dimensions: 'Ø110×40mm',
    material: 'HT200灰铸铁',
    notes: '装配时需涂抹密封胶，确保密封性能',
  },
  'rear-cover': {
    specifications: { '密封类型': '油封', '轴承室精度': 'IT6', '配合方式': '过渡配合' },
    usage: '后端盖，支撑后轴承并密封电机后部',
    category: '端盖件',
    manufacturer: '精密轴承配件厂',
    modelNumber: 'RC-110A',
    weight: '2.8kg',
    dimensions: 'Ø110×40mm',
    material: 'HT200灰铸铁',
    notes: '散热风扇安装面需保持清洁',
  },
  'rotor': {
    specifications: { '槽数': '28', '导体类型': '铸铝', '动平衡精度': 'G2.5' },
    usage: '转子组件，产生旋转磁场并输出扭矩',
    category: '核心件',
    manufacturer: '中德电机集团',
    modelNumber: 'RT-120C',
    weight: '8.6kg',
    dimensions: 'Ø120×200mm',
    material: '硅钢片DW310+铸铝',
    notes: '动平衡测试合格后方可安装，严禁磕碰',
  },
  'shaft': {
    specifications: { '轴径': 'Ø35mm', '键槽': '10×8mm', '硬度': 'HRC58-62' },
    usage: '输出轴，传递电机扭矩至负载设备',
    category: '传动件',
    manufacturer: '东方轴业',
    modelNumber: 'OS-35K',
    weight: '4.1kg',
    dimensions: 'Ø20-35×350mm',
    material: '40Cr调质钢',
    notes: '安装时注意键槽对齐方向，表面不得有划痕',
  },
  'cooling-fan': {
    specifications: { '叶片数': '8', '风量': '2.5m³/min', '材质': '铝合金' },
    usage: '散热风扇，强制风冷降低电机运行温度',
    category: '散热件',
    manufacturer: '华通风机',
    modelNumber: 'CF-150A',
    weight: '0.8kg',
    dimensions: 'Ø150×30mm',
    material: 'ZL102铝合金',
    notes: '旋转方向须与电机转向匹配，定期清理灰尘',
  },
  'terminal-box': {
    specifications: { '接线方式': '星形/三角形', '电缆入口': 'M25', '防护等级': 'IP55' },
    usage: '接线盒，连接外部电源线与电机绕组',
    category: '电气件',
    manufacturer: '安达电气',
    modelNumber: 'TB-80B',
    weight: '1.5kg',
    dimensions: '80×60×60mm',
    material: 'ABS工程塑料',
    notes: '接线前确认电源已断开，注意U/V/W相序',
  },
  'bolt': {
    specifications: { '规格': 'M8×60', '强度等级': '8.8级', '表面处理': '镀锌' },
    usage: '固定螺栓，连接端盖与壳体',
    category: '紧固件',
    manufacturer: '标准件厂',
    modelNumber: 'GB5783-M8×60',
    weight: '0.03kg',
    dimensions: 'M8×60mm',
    material: '35CrMo合金钢',
    notes: '拧紧力矩: 25N·m，对角交叉拧紧',
  },
  'bearing': {
    specifications: { '型号': '6307-2RS', '内径': 'Ø35mm', '外径': 'Ø80mm' },
    usage: '深沟球轴承，支撑转子旋转并降低摩擦',
    category: '轴承件',
    manufacturer: 'NSK',
    modelNumber: '6307-2RS',
    weight: '0.44kg',
    dimensions: 'Ø35×80×21mm',
    material: 'GCr15轴承钢',
    notes: '安装时使用专用压入工具，严禁敲击外圈',
  },
};

const partNameKeywordMap: Record<string, string> = {
  '底座': 'motor-base',
  '壳体': 'motor-body',
  '前端盖': 'front-cover',
  '后端盖': 'rear-cover',
  '转子': 'rotor',
  '输出轴': 'shaft',
  '散热风扇': 'cooling-fan',
  '接线盒': 'terminal-box',
  '螺栓': 'bolt',
  '轴承': 'bearing',
};

export const getPartInfo = (partId: string, partName: string): PartInfo => {
  for (const [keyword, infoKey] of Object.entries(partNameKeywordMap)) {
    if (partName.includes(keyword)) {
      const info = defaultPartInfoMap[infoKey];
      if (info) {
        return { partId, ...info };
      }
    }
  }

  return {
    partId,
    specifications: { '编号': partId.slice(0, 8) },
    usage: '工业设备零部件',
    category: '通用件',
    manufacturer: '—',
    modelNumber: '—',
    weight: '—',
    dimensions: '—',
    material: '—',
    notes: '暂无备注信息',
  };
};

export const getPartInfoByCategory = (category: string): PartInfo[] => {
  const results: PartInfo[] = [];
  for (const [key, info] of Object.entries(defaultPartInfoMap)) {
    if (info.category === category) {
      results.push({ partId: key, ...info });
    }
  }
  return results;
};

export const getAllCategories = (): string[] => {
  const categories = new Set<string>();
  for (const info of Object.values(defaultPartInfoMap)) {
    categories.add(info.category);
  }
  return Array.from(categories);
};
