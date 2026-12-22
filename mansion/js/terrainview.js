/* Math Mansion terrain mesh: draws the ground as solid triangles in plain WebGL 2 (no library), before the splats.
   It writes depth, so hills hide what is behind them; the splats are then depth-tested against it (see MP.Splat.draw(true)).
   Input: arrays from js/mansion.js (mesh(...)): pos (xyz), nrm (xyz), col (rgb 0..1), idx (triangles).
   Light: one directional light and a soft sky term, so slopes read without any splats. */
(function (root) {
  'use strict';
  var MM = root.MM = root.MM || {};
  var MP = root.MP;

  var VS = '#version 300 es\n' +
    'in vec3 aPos; in vec3 aNrm; in vec3 aCol;\n' +
    'uniform mat4 uView; uniform mat4 uProj;\n' +
    'out vec3 vCol;\n' +
    'void main() {\n' +
    '  vec3 L = normalize(vec3(0.45, 1.0, 0.35));\n' +
    '  float diff = max(dot(normalize(aNrm), L), 0.0);\n' +
    '  vCol = aCol * (0.62 + 0.38 * diff);\n' +
    '  gl_Position = uProj * uView * vec4(aPos, 1.0);\n' +
    '}\n';
  var FS = '#version 300 es\n' +
    'precision mediump float;\n' +
    'in vec3 vCol; out vec4 outColor;\n' +
    'void main() { outColor = vec4(vCol, 1.0); }\n';

  var gl = null, prog = null, vao = null, nIdx = 0, uView = null, uProj = null;

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('terrain shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function buf(target, data, kind) { var b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, kind || gl.STATIC_DRAW); return b; }

  // context: the splat renderer's WebGL 2 context (MP.Splat.gl())
  function init(context) {
    gl = context;
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('terrain link: ' + gl.getProgramInfoLog(prog));
    uView = gl.getUniformLocation(prog, 'uView'); uProj = gl.getUniformLocation(prog, 'uProj');
    return true;
  }
  // m: { pos: Float32Array, nrm: Float32Array, col: Float32Array, idx: Uint32Array }
  function set(m) {
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var names = ['aPos', 'aNrm', 'aCol'], arrs = [m.pos, m.nrm, m.col];
    names.forEach(function (n, i) {
      var loc = gl.getAttribLocation(prog, n);
      buf(gl.ARRAY_BUFFER, arrs[i]);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    });
    var ib = buf(gl.ELEMENT_ARRAY_BUFFER, m.idx);
    gl.bindVertexArray(null);
    nIdx = m.idx.length;
  }
  // clears the frame (colour and depth), then draws the mesh with depth
  function draw(view, proj, w, h) {
    if (!vao) return;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1.0);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(prog); gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(uView, false, view); gl.uniformMatrix4fv(uProj, false, proj);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND);
  }

  MM.terrainView = { init: init, set: set, draw: draw };
})(typeof window !== 'undefined' ? window : globalThis);
