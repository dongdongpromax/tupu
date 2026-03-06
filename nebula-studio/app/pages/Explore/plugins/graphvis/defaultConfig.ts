export const config = {
  node: {
    label: { show: true, color: '120,120,120', font: 'normal 12px Arial', textPosition: 'Bottom_Center' },
    shape: 'circle',
    color: '50,155,230',
    borderColor: '255,255,255',
    borderWidth: 2,
    size: 46,
    selected: { borderColor: '50,50,240', borderAlpha: 1, borderWidth: 3, showShadow: true, shadowBlur: 30, shadowColor: '50,80,250' },
  },
  link: {
    label: { show: true, color: '120,120,120', font: 'normal 10px Arial', background: '250,250,250' },
    lineType: 'straight',
    color: '200,200,200',
    lineWidth: 2,
    showArrow: true,
    selected: { color: '50,120,230' },
  },
  highLightNeiber: false,
  wheelZoom: 0.8,
};

export const getDefaultConfig = () => Object.assign({}, config);