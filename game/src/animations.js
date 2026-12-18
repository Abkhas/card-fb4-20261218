// Lightweight animation state: deal stagger, card flip, chain snap, floaters, Bell pulse, win flourish.
export function createAnimations() {
  return {
    deal: {},
    flips: {},
    chainSnap: null,
    floaters: [],
    bellPulse: 0,
    overburnFlash: 0,
    resultFlourish: 0,
    time: 0,
  };
}

export function resetAnimations(anim) {
  anim.deal = {};
  anim.flips = {};
  anim.chainSnap = null;
  anim.floaters = [];
  anim.bellPulse = 0;
  anim.overburnFlash = 0;
  anim.resultFlourish = 0;
}

export function settleAnimations(anim) {
  anim.deal = {};
  anim.flips = {};
  anim.chainSnap = null;
  anim.floaters = [];
  anim.bellPulse = 0;
  anim.overburnFlash = 0;
  anim.resultFlourish = 1;
}

export function triggerDeal(anim, cards, { stagger = 0.08, speed = 3.2 } = {}) {
  anim.deal = {};
  cards.forEach((card, index) => {
    anim.deal[card.uid] = { t: -index * stagger, speed };
  });
}

export function triggerFlip(anim, uid, from, speed = 4.6) {
  anim.flips[uid] = { t: 0, from, speed };
}

export function triggerChainSnap(anim, uid, fromX, fromY, speed = 5.2) {
  anim.chainSnap = { uid, t: 0, fromX, fromY, speed };
}

export function addFloater(anim, text, x, y, color = '#ffe08a', size = 30, speed = 1.4) {
  anim.floaters.push({ text, x, y, color, size, t: 0, speed });
}

export function updateAnimations(anim, dt) {
  anim.time += dt;
  for (const key of Object.keys(anim.deal)) {
    const item = anim.deal[key];
    item.t += dt * item.speed;
    if (item.t >= 1.4) delete anim.deal[key];
  }
  for (const key of Object.keys(anim.flips)) {
    const item = anim.flips[key];
    item.t += dt * item.speed;
    if (item.t >= 1) delete anim.flips[key];
  }
  if (anim.chainSnap) {
    anim.chainSnap.t += dt * anim.chainSnap.speed;
    if (anim.chainSnap.t >= 1) anim.chainSnap = null;
  }
  anim.floaters = anim.floaters.filter((f) => {
    f.t += dt * f.speed;
    return f.t < 1;
  });
  anim.bellPulse = Math.max(0, anim.bellPulse - dt * 2.4);
  anim.overburnFlash = Math.max(0, anim.overburnFlash - dt * 1.8);
  if (anim.resultFlourish < 1) anim.resultFlourish = Math.min(1, anim.resultFlourish + dt * 1.4);
}
