/* ============================================================
   《老巷弹珠》 marbles.js — 弹珠种类属性与Canvas渲染
   ============================================================ */

const Marbles = (() => {

  // 弹珠属性定义
  const TYPES = {
    glass: {
      id: 'glass',
      name: '猫眼珠',
      desc: '经典透明彩色花芯弹珠',
      mass: 1.0,
      restitution: 0.85,
      friction: 0.985,
      radius: 16,
      audioType: 'glass',
      unlockLevel: 0,   // 初始即有
      colors: {
        base: '#4da6cc',
        highlight: '#a8e0f7',
        core: '#1a6b8a',
        accent: '#e8f8ff',
      }
    },
    ceramic: {
      id: 'ceramic',
      name: '瓷白珠',
      desc: '牛奶白色质感，质量沉稳',
      mass: 1.4,
      restitution: 0.75,
      friction: 0.982,
      radius: 17,
      audioType: 'ceramic',
      unlockLevel: 3,
      colors: {
        base: '#e8ddd0',
        highlight: '#ffffff',
        core: '#c4b5a0',
        accent: '#f5f0e8',
      }
    },
    metal: {
      id: 'metal',
      name: '铁弹珠',
      desc: '金属质感，超重碰撞极稳',
      mass: 2.0,
      restitution: 0.65,
      friction: 0.978,
      radius: 15,
      audioType: 'metal',
      unlockLevel: 6,
      colors: {
        base: '#8a8a8a',
        highlight: '#d4d4d4',
        core: '#4a4a4a',
        accent: '#e8e8e8',
      }
    },
    rainbow: {
      id: 'rainbow',
      name: '彩虹炫光珠',
      desc: '绚丽渐变，碰撞高弹性',
      mass: 0.9,
      restitution: 0.92,
      friction: 0.988,
      radius: 16,
      audioType: 'rainbow',
      unlockLevel: 10,
      colors: {
        base: '#ff6b9d',
        highlight: '#ffd93d',
        core: '#6c5ce7',
        accent: '#a8e6cf',
      }
    },
  };

  // 目标珠（NPC弹珠）
  const TARGET_MARBLE = {
    mass: 1.0,
    restitution: 0.8,
    friction: 0.985,
    radius: 14,
    audioType: 'glass',
    colors: {
      base: '#cd853f',
      highlight: '#f0d8a0',
      core: '#8b6914',
      accent: '#ffe8c0',
    }
  };

  /**
   * 在Canvas上渲染弹珠（带玻璃光泽与阴影）
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {number} radius
   * @param {Object} colors - { base, highlight, core, accent }
   * @param {string} type - marble type for special rendering
   */
  function drawMarble(ctx, x, y, radius, colors, type) {
    ctx.save();

    // 底部阴影
    const shadowGrad = ctx.createRadialGradient(x + 2, y + 3, 0, x + 2, y + 3, radius * 1.5);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.3)');
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(x + 2, y + 3, radius * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();

    // 主体渐变球
    const bodyGrad = ctx.createRadialGradient(
      x - radius * 0.3, y - radius * 0.3, radius * 0.1,
      x, y, radius
    );

    if (type === 'rainbow') {
      // 彩虹渐变
      bodyGrad.addColorStop(0, '#ffd93d');
      bodyGrad.addColorStop(0.25, '#ff6b9d');
      bodyGrad.addColorStop(0.5, '#a8e6cf');
      bodyGrad.addColorStop(0.75, '#6c5ce7');
      bodyGrad.addColorStop(1, '#2d3436');
    } else if (type === 'metal') {
      // 金属光泽
      bodyGrad.addColorStop(0, colors.highlight);
      bodyGrad.addColorStop(0.3, colors.base);
      bodyGrad.addColorStop(0.6, colors.core);
      bodyGrad.addColorStop(0.8, colors.base);
      bodyGrad.addColorStop(1, colors.core);
    } else {
      bodyGrad.addColorStop(0, colors.highlight);
      bodyGrad.addColorStop(0.4, colors.base);
      bodyGrad.addColorStop(1, colors.core);
    }

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // 猫眼芯（仅glass类型）
    if (type === 'glass') {
      ctx.save();
      ctx.globalAlpha = 0.5;
      const coreGrad = ctx.createLinearGradient(x - radius * 0.4, y - radius * 0.5, x + radius * 0.4, y + radius * 0.5);
      coreGrad.addColorStop(0, '#ff6b3d');
      coreGrad.addColorStop(0.5, '#ffd93d');
      coreGrad.addColorStop(1, '#2ecc71');
      ctx.beginPath();
      // 花芯形状：偏转的椭圆
      ctx.ellipse(x, y, radius * 0.15, radius * 0.6, Math.PI * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.restore();
    }

    // 瓷白珠的哑光质感
    if (type === 'ceramic') {
      ctx.save();
      ctx.globalAlpha = 0.15;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    // 高光点
    const hlGrad = ctx.createRadialGradient(
      x - radius * 0.35, y - radius * 0.35, 0,
      x - radius * 0.35, y - radius * 0.35, radius * 0.45
    );
    hlGrad.addColorStop(0, 'rgba(255,255,255,0.7)');
    hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(x - radius * 0.35, y - radius * 0.35, radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = hlGrad;
    ctx.fill();

    // 小高光点
    ctx.beginPath();
    ctx.arc(x - radius * 0.25, y - radius * 0.28, radius * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();

    // 边缘轮廓
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 绘制泥坑
   */
  function drawPit(ctx, x, y, radius) {
    ctx.save();
    // 坑边缘
    const rimGrad = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius);
    rimGrad.addColorStop(0, '#2a1f14');
    rimGrad.addColorStop(0.6, '#3a2f24');
    rimGrad.addColorStop(1, '#5a4a38');
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // 内阴影
    const innerGrad = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.6);
    innerGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
    innerGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // 坑边缘高光
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(196,162,70,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * 绘制障碍物（砖头）
   */
  function drawBrick(ctx, x, y, w, h) {
    ctx.save();
    // 砖体
    const brickGrad = ctx.createLinearGradient(x, y, x, y + h);
    brickGrad.addColorStop(0, '#a0522d');
    brickGrad.addColorStop(0.5, '#8b4513');
    brickGrad.addColorStop(1, '#6d3310');
    ctx.fillStyle = brickGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();

    // 砖面纹理线
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h * 0.5);
    ctx.lineTo(x + w - 2, y + h * 0.5);
    ctx.stroke();

    // 高光
    ctx.fillStyle = 'rgba(255,200,150,0.12)';
    ctx.fillRect(x + 2, y + 2, w - 4, h * 0.3);

    // 轮廓
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 绘制水洼
   */
  function drawPuddle(ctx, x, y, radius) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, '#3a6ea5');
    grad.addColorStop(0.7, '#2c5280');
    grad.addColorStop(1, 'rgba(44,82,128,0)');
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    // ripple
    ctx.strokeStyle = 'rgba(168,224,247,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 0.5, radius * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 绘制清场圆圈
   */
  function drawRing(ctx, x, y, radius) {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(196,162,70,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /**
   * 绘制终点区域
   */
  function drawGoalZone(ctx, x, y, radius) {
    ctx.save();
    ctx.globalAlpha = 0.2;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, '#ffd93d');
    grad.addColorStop(1, 'rgba(255,217,61,0)');
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#ffd93d';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  return {
    TYPES,
    TARGET_MARBLE,
    drawMarble,
    drawPit,
    drawBrick,
    drawPuddle,
    drawRing,
    drawGoalZone,
  };
})();
