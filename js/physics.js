/* ============================================================
   《老巷弹珠》 physics.js — 2D物理碰撞引擎
   圆体碰撞、泥地摩擦、泥坑引力、墙壁反弹
   ============================================================ */

const Physics = (() => {

  /**
   * 两圆碰撞检测与弹性响应
   * @param {Object} a - { x, y, vx, vy, radius, mass }
   * @param {Object} b - { x, y, vx, vy, radius, mass }
   * @param {number} restitution - 弹性系数 (0~1)
   * @returns {number|null} 碰撞强度（归一化），若无碰撞返回null
   */
  function circleCollision(a, b, restitution = 0.85) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const minDist = a.radius + b.radius;
    if (dist >= minDist || dist === 0) return null;

    // 法线方向
    const nx = dx / dist;
    const ny = dy / dist;

    // 分离重叠
    const overlap = minDist - dist;
    const totalMass = a.mass + b.mass;
    a.x -= nx * overlap * (b.mass / totalMass);
    a.y -= ny * overlap * (b.mass / totalMass);
    b.x += nx * overlap * (a.mass / totalMass);
    b.y += ny * overlap * (a.mass / totalMass);

    // 相对速度
    const dvx = a.vx - b.vx;
    const dvy = a.vy - b.vy;
    const dvDotN = dvx * nx + dvy * ny;

    // 只在趋近时碰撞
    if (dvDotN <= 0) return null;

    const j = (-(1 + restitution) * dvDotN) / (1 / a.mass + 1 / b.mass);

    a.vx += (j / a.mass) * nx;
    a.vy += (j / a.mass) * ny;
    b.vx -= (j / b.mass) * nx;
    b.vy -= (j / b.mass) * ny;

    // 碰撞强度 0~1
    const speed = Math.sqrt(dvx * dvx + dvy * dvy);
    return Math.min(speed / 600, 1);
  }

  /**
   * 圆与矩形障碍物碰撞
   * @param {Object} circle - { x, y, vx, vy, radius }
   * @param {Object} rect - { x, y, w, h }
   * @param {number} restitution
   * @returns {number|null} 碰撞强度
   */
  function circleRectCollision(circle, rect, restitution = 0.7) {
    // 最近点
    const cx = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
    const dx = circle.x - cx;
    const dy = circle.y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist >= circle.radius || dist === 0) return null;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = circle.radius - dist;
    circle.x += nx * overlap;
    circle.y += ny * overlap;

    const dot = circle.vx * nx + circle.vy * ny;
    if (dot >= 0) return null;

    circle.vx -= (1 + restitution) * dot * nx;
    circle.vy -= (1 + restitution) * dot * ny;

    const speed = Math.sqrt(circle.vx * circle.vx + circle.vy * circle.vy);
    return Math.min(speed / 400, 1);
  }

  /**
   * 边界墙壁碰撞
   * @param {Object} circle
   * @param {number} canvasW
   * @param {number} canvasH
   * @param {number} restitution
   * @returns {number|null} 碰撞强度
   */
  function wallBounce(circle, canvasW, canvasH, restitution = 0.65) {
    let hit = null;
    if (circle.x - circle.radius < 0) {
      circle.x = circle.radius;
      circle.vx = -circle.vx * restitution;
      hit = Math.abs(circle.vx) / 400;
    } else if (circle.x + circle.radius > canvasW) {
      circle.x = canvasW - circle.radius;
      circle.vx = -circle.vx * restitution;
      hit = Math.abs(circle.vx) / 400;
    }
    if (circle.y - circle.radius < 0) {
      circle.y = circle.radius;
      circle.vy = -circle.vy * restitution;
      hit = Math.abs(circle.vy) / 400;
    } else if (circle.y + circle.radius > canvasH) {
      circle.y = canvasH - circle.radius;
      circle.vy = -circle.vy * restitution;
      hit = Math.abs(circle.vy) / 400;
    }
    return hit !== null ? Math.min(hit, 1) : null;
  }

  /**
   * 地面摩擦力
   * @param {Object} circle
   * @param {number} friction - 摩擦系数 (0~1, 越大越滑)
   */
  function applyFriction(circle, friction = 0.985) {
    circle.vx *= friction;
    circle.vy *= friction;
    // 极小速度归零
    const speed = Math.sqrt(circle.vx * circle.vx + circle.vy * circle.vy);
    if (speed < 0.3) {
      circle.vx = 0;
      circle.vy = 0;
    }
  }

  /**
   * 水洼减速区
   * @param {Object} circle
   * @param {Object} puddle - { x, y, radius }
   * @param {number} slowFactor
   * @returns {boolean} 是否在水洼中
   */
  function puddleSlow(circle, puddle, slowFactor = 0.95) {
    const dx = circle.x - puddle.x;
    const dy = circle.y - puddle.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < puddle.radius + circle.radius) {
      circle.vx *= slowFactor;
      circle.vy *= slowFactor;
      return true;
    }
    return false;
  }

  /**
   * 泥坑引力场
   * @param {Object} circle
   * @param {Object} pit - { x, y, radius }
   * @param {number} strength - 引力强度
   * @returns {'captured'|'pulling'|null}
   */
  function pitGravity(circle, pit, strength = 0.15) {
    const dx = pit.x - circle.x;
    const dy = pit.y - circle.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // 进入坑中心
    if (dist < pit.radius * 0.4) {
      return 'captured';
    }

    // 引力范围
    const pullRange = pit.radius * 2.5;
    if (dist < pullRange) {
      const force = strength * (1 - dist / pullRange);
      const nx = dx / dist;
      const ny = dy / dist;
      circle.vx += nx * force;
      circle.vy += ny * force;
      return 'pulling';
    }

    return null;
  }

  /**
   * 斜坡重力
   * @param {Object} circle
   * @param {Object} slope - { angle, strength }
   */
  function slopeGravity(circle, slope) {
    if (!slope) return;
    circle.vx += Math.cos(slope.angle) * slope.strength;
    circle.vy += Math.sin(slope.angle) * slope.strength;
  }

  /**
   * 计算弹珠速度大小
   */
  function speed(circle) {
    return Math.sqrt(circle.vx * circle.vx + circle.vy * circle.vy);
  }

  /**
   * 判断弹珠是否在圆形区域外（用于清场判定）
   */
  function isOutsideCircle(marble, ring) {
    const dx = marble.x - ring.x;
    const dy = marble.y - ring.y;
    return Math.sqrt(dx * dx + dy * dy) > ring.radius;
  }

  return {
    circleCollision,
    circleRectCollision,
    wallBounce,
    applyFriction,
    puddleSlow,
    pitGravity,
    slopeGravity,
    speed,
    isOutsideCircle,
  };
})();
