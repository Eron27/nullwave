'use strict';
// weapon models mounted on the player chassis

const Armory = {
  // draws the equipped weapons in the player's local frame (origin at the player, +x along the aim, +y to its right).
  // layer 'under' comes before the body sprite, 'over' after it
  drawMounted(ctx, p, g, R, layer) {},

  // world position where a shot at angle a leaves; shots along the aim leave from the weapon's muzzle, others from the centre
  muzzle(p, w, a, fwd, out) {
    out[0] = p.x + Math.cos(a) * fwd;
    out[1] = p.y + Math.sin(a) * fwd;
    return out;
  },
};
