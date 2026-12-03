import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group } from '../vendor/three.module.min.js';
import { createCharacter, getLayout } from '../characters.js';

for (const alternate of [false, true]) {
  for (let n = 1; n <= 10; n += 1) {
    test(`${n}: ${alternate ? 'alternate' : 'default'} mesh and layout`, () => {
      const layout = getLayout(n, alternate);
      const model = createCharacter(n, { alternate, label: false });
      const { blocks, features, face, restPositions, number, width, height } = model.userData;
      assert.ok(model instanceof Group);
      assert.equal(number, n);
      assert.equal(blocks.length, n);
      assert.equal(restPositions.length, n);
      assert.equal(layout.length, n);
      assert.equal(new Set(layout.map(p => p.join(','))).size, n);
      assert.equal(face, features);
      assert.equal(features.parent, model);
      for (let i = 0; i < n; i += 1) {
        assert.ok(blocks[i].isMesh);
        assert.equal(blocks[i].parent, model);
        assert.deepEqual(blocks[i].position.toArray(), layout[i]);
        assert.deepEqual(restPositions[i].toArray(), layout[i]);
        assert.notEqual(restPositions[i], blocks[i].position);
      }
      model.traverse(mesh => {
        if (!mesh.isMesh) return;
        const p = mesh.geometry.getAttribute('position');
        assert.ok(p.count > 0);
        assert.ok(p.array.every(Number.isFinite));
        const normal = mesh.geometry.getAttribute('normal');
        assert.ok(normal.array.every(Number.isFinite));
      });
      const bounds = new Box3().setFromObject(model);
      assert.ok(bounds.min.y >= -0.005);
      assert.ok(height + 1e-5 >= bounds.max.y);
      assert.ok(width + 1e-5 >= bounds.max.x - bounds.min.x);
    });
  }
}

test('animation transforms, visibility, scratch paths and layout are instance-local', () => {
  for (let n = 1; n <= 10; n += 1) {
    const a = createCharacter(n);
    const b = createCharacter(n);
    const c = getLayout(n);
    a.position.x = 100;
    a.userData.blocks[0].position.y += 123;
    a.userData.restPositions[0].z = 456;
    a.userData.features.visible = false;
    a.userData.features.scale.setScalar(0.2);
    a.userData.layout[0][0] = -503;
    c[0][0] = 506;
    assert.equal(b.position.x, 0);
    assert.ok(b.userData.features.visible);
    assert.deepEqual(b.userData.features.scale.toArray(), [1, 1, 1]);
    assert.deepEqual(b.userData.blocks[0].position.toArray(), getLayout(n)[0]);
    assert.deepEqual(b.userData.restPositions[0].toArray(), getLayout(n)[0]);
    assert.deepEqual(b.userData.layout[0], getLayout(n)[0]);
    assert.notEqual(a.userData.blocks[0], b.userData.blocks[0]);
    assert.notEqual(a.userData.features.children[0], b.userData.features.children[0]);
  }
});

test('supported layout range and Numberblock Ten launch formation', () => {
  for (const invalid of [0, 11, NaN, 2.5, '5', null]) {
    assert.throws(() => getLayout(invalid), RangeError);
    assert.throws(() => createCharacter(invalid), RangeError);
  }
  const normal = getLayout(10);
  const rocket = getLayout(10, true);
  assert.equal(new Set(normal.map(p => p[1])).size, 5);
  assert.equal(new Set(rocket.map(p => p[1])).size, 10);
  assert.ok(rocket.every(p => p[0] === 0));
});

test('Eight has exactly eight tentacles and its lowest pair reaches the floor', () => {
  for (const alternate of [false,true]) {
    const eight = createCharacter(8, { alternate, label: false });
    const tentacles = eight.userData.features.children.filter(o => o.name.startsWith('Eight tentacle '));
    assert.equal(tentacles.length, 8);
    assert.equal(tentacles.filter(t => new Box3().setFromObject(t).min.y < .085).length, 2);
    for (const detail of eight.userData.features.children.filter(o => !tentacles.includes(o))) {
      assert.ok(new Box3().setFromObject(detail).min.y >= .25);
    }
  }
});

test('Three has three visible button nodes with the top button clear of the smile', () => {
  for (const alternate of [false,true]) {
    const three = createCharacter(3, { alternate, label: false });
    const buttons = three.userData.features.children.filter(o => o.name.startsWith('Three button '));
    assert.equal(buttons.length, 3);
    const top = buttons.reduce((a,b) => a.position.y > b.position.y ? a : b);
    assert.ok(new Box3().setFromObject(top).min.x > .23);
    assert.ok(new Box3().setFromObject(top).min.z > .46);
  }
});
