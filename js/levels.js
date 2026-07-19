/* ============================================================
   《老巷弹珠》 levels.js — 10关关卡配置与图鉴数据
   ============================================================ */

const Levels = (() => {

  /**
   * 关卡配置说明:
   * - type: 'pit' (进坑关), 'circle' (清场击珠), 'obstacle' (障碍导向)
   * - maxShots: 最大弹射次数
   * - star3/star2: 3星/2星所需最少剩余步数
   * - playerStart: 玩家弹珠初始位置 (百分比, 相对canvas)
   * - pits: 泥坑 [{x%, y%, radius}]
   * - targets: 目标珠 [{x%, y%}]
   * - bricks: 砖头 [{x%, y%, w, h}]
   * - puddles: 水洼 [{x%, y%, radius}]
   * - ring: 清场圈 {x%, y%, radius}
   * - slope: 斜坡 {angle, strength}
   * - friction: 地面摩擦系数
   * - unlock: 通关解锁内容
   * - collectible: 收集品图鉴
   */
  const DATA = [
    // ===== 第1关：胡同口初试 =====
    {
      id: 1,
      name: '胡同口初试',
      desc: '第一次弹珠，把弹珠弹进泥坑里吧！',
      type: 'pit',
      maxShots: 5,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.985,
      playerStart: { x: 0.5, y: 0.8 },
      pits: [
        { x: 0.5, y: 0.35, radius: 30 }
      ],
      targets: [],
      bricks: [],
      puddles: [],
      ring: null,
      slope: null,
      collectible: { emoji: '🍭', name: '大公鸡糖' },
      unlock: null,
    },

    // ===== 第2关：大树下进坑 =====
    {
      id: 2,
      name: '大树下进坑',
      desc: '远距离挑战，控制好力度！',
      type: 'pit',
      maxShots: 5,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.984,
      playerStart: { x: 0.2, y: 0.85 },
      pits: [
        { x: 0.75, y: 0.25, radius: 28 }
      ],
      targets: [],
      bricks: [],
      puddles: [],
      ring: null,
      slope: null,
      collectible: { emoji: '🚗', name: '铁皮小汽车' },
      unlock: null,
    },

    // ===== 第3关：砖头阵地 =====
    {
      id: 3,
      name: '砖头阵地',
      desc: '利用砖头反弹进坑，解锁新弹珠！',
      type: 'pit',
      maxShots: 5,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.984,
      playerStart: { x: 0.5, y: 0.82 },
      pits: [
        { x: 0.7, y: 0.28, radius: 28 }
      ],
      targets: [],
      bricks: [
        { x: 0.45, y: 0.45, w: 80, h: 22 },
        { x: 0.62, y: 0.55, w: 22, h: 60 },
      ],
      puddles: [],
      ring: null,
      slope: null,
      collectible: null,
      unlock: { type: 'marble', marbleId: 'ceramic', name: '瓷白珠 (牛奶珠)' },
    },

    // ===== 第4关：泥水洼陷阱 =====
    {
      id: 4,
      name: '泥水洼陷阱',
      desc: '穿过水洼减速区，精确进坑！',
      type: 'pit',
      maxShots: 6,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.985,
      playerStart: { x: 0.3, y: 0.82 },
      pits: [
        { x: 0.65, y: 0.25, radius: 28 }
      ],
      targets: [],
      bricks: [],
      puddles: [
        { x: 0.45, y: 0.55, radius: 50 },
        { x: 0.6, y: 0.48, radius: 35 },
      ],
      ring: null,
      slope: null,
      collectible: { emoji: '📚', name: '老式连环画' },
      unlock: null,
    },

    // ===== 第5关：击珠清场 =====
    {
      id: 5,
      name: '击珠清场',
      desc: '把圈里的弹珠全部撞出去！',
      type: 'circle',
      maxShots: 5,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.985,
      playerStart: { x: 0.5, y: 0.82 },
      pits: [],
      targets: [
        { x: 0.45, y: 0.38 },
        { x: 0.55, y: 0.35 },
        { x: 0.5,  y: 0.42 },
      ],
      bricks: [],
      puddles: [],
      ring: { x: 0.5, y: 0.38, radius: 90 },
      slope: null,
      collectible: { emoji: '📺', name: '黑白电视机' },
      unlock: null,
    },

    // ===== 第6关：三坑连环战 =====
    {
      id: 6,
      name: '三坑连环战',
      desc: '把两颗目标珠分别撞入不同坑中！',
      type: 'pit',
      maxShots: 6,
      star3Shots: 2,
      star2Shots: 4,
      friction: 0.984,
      playerStart: { x: 0.5, y: 0.85 },
      pits: [
        { x: 0.25, y: 0.3, radius: 26 },
        { x: 0.75, y: 0.3, radius: 26 },
      ],
      targets: [
        { x: 0.35, y: 0.5 },
        { x: 0.65, y: 0.5 },
      ],
      bricks: [
        { x: 0.48, y: 0.35, w: 20, h: 50 },
      ],
      puddles: [],
      ring: null,
      slope: null,
      collectible: null,
      unlock: { type: 'marble', marbleId: 'metal', name: '铁弹珠 (金属球)' },
    },

    // ===== 第7关：斜坡挑战 =====
    {
      id: 7,
      name: '斜坡挑战',
      desc: '克服重力斜坡，精准入坑！',
      type: 'pit',
      maxShots: 6,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.984,
      playerStart: { x: 0.3, y: 0.82 },
      pits: [
        { x: 0.7, y: 0.22, radius: 28 },
      ],
      targets: [],
      bricks: [
        { x: 0.5, y: 0.5, w: 70, h: 18 },
      ],
      puddles: [],
      ring: null,
      slope: { angle: -Math.PI * 0.08, strength: 0.08 },
      collectible: { emoji: '🧵', name: '老式缝纫机' },
      unlock: null,
    },

    // ===== 第8关：障碍重重 =====
    {
      id: 8,
      name: '障碍重重',
      desc: '砖头和水洼夹击，打出精准清场！',
      type: 'circle',
      maxShots: 6,
      star3Shots: 2,
      star2Shots: 4,
      friction: 0.984,
      playerStart: { x: 0.5, y: 0.85 },
      pits: [],
      targets: [
        { x: 0.4, y: 0.35 },
        { x: 0.6, y: 0.4 },
      ],
      bricks: [
        { x: 0.35, y: 0.52, w: 60, h: 18 },
      ],
      puddles: [
        { x: 0.55, y: 0.58, radius: 40 },
      ],
      ring: { x: 0.5, y: 0.38, radius: 100 },
      slope: null,
      collectible: { emoji: '📻', name: '老式便携收音机' },
      unlock: null,
    },

    // ===== 第9关：老街冰面 =====
    {
      id: 9,
      name: '老街冰面',
      desc: '冰面极滑！精确控制力度！',
      type: 'pit',
      maxShots: 5,
      star3Shots: 1,
      star2Shots: 3,
      friction: 0.996,  // 冰面超滑
      playerStart: { x: 0.2, y: 0.8 },
      pits: [
        { x: 0.75, y: 0.25, radius: 26 },
      ],
      targets: [],
      bricks: [
        { x: 0.45, y: 0.4, w: 50, h: 18 },
        { x: 0.6, y: 0.6, w: 18, h: 50 },
      ],
      puddles: [],
      ring: null,
      slope: null,
      collectible: { emoji: '🥫', name: '麦乳精罐' },
      unlock: null,
    },

    // ===== 第10关：终极回忆战 =====
    {
      id: 10,
      name: '终极回忆战',
      desc: '综合挑战！通关解锁彩虹炫光珠！',
      type: 'pit',
      maxShots: 8,
      star3Shots: 3,
      star2Shots: 5,
      friction: 0.984,
      playerStart: { x: 0.5, y: 0.88 },
      pits: [
        { x: 0.25, y: 0.2, radius: 26 },
        { x: 0.75, y: 0.2, radius: 26 },
      ],
      targets: [
        { x: 0.4, y: 0.45 },
        { x: 0.6, y: 0.45 },
        { x: 0.5, y: 0.55 },
      ],
      bricks: [
        { x: 0.3, y: 0.35, w: 60, h: 18 },
        { x: 0.65, y: 0.35, w: 60, h: 18 },
        { x: 0.48, y: 0.62, w: 18, h: 45 },
      ],
      puddles: [
        { x: 0.5, y: 0.3, radius: 30 },
      ],
      ring: null,
      slope: null,
      collectible: { emoji: '🏆', name: '童年大满贯奖牌' },
      unlock: { type: 'marble', marbleId: 'rainbow', name: '彩虹炫光珠' },
    },
  ];

  // 图鉴数据（收集品全集）
  const COLLECTION = [
    { emoji: '🍭', name: '大公鸡糖',       levelId: 1 },
    { emoji: '🚗', name: '铁皮小汽车',     levelId: 2 },
    { emoji: '📚', name: '老式连环画',     levelId: 4 },
    { emoji: '📺', name: '黑白电视机',     levelId: 5 },
    { emoji: '🧵', name: '老式缝纫机',     levelId: 7 },
    { emoji: '📻', name: '老式便携收音机', levelId: 8 },
    { emoji: '🥫', name: '麦乳精罐',       levelId: 9 },
    { emoji: '🏆', name: '童年大满贯奖牌', levelId: 10 },
  ];

  function getLevel(id) {
    return DATA.find(l => l.id === id) || null;
  }

  function getAllLevels() {
    return DATA;
  }

  function getCollection() {
    return COLLECTION;
  }

  return {
    DATA,
    COLLECTION,
    getLevel,
    getAllLevels,
    getCollection,
  };
})();
