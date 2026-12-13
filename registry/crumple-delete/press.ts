import type { Sheet } from './paper'

const VERTEX = `#version 300 es
in vec3 at;
in vec2 uv;
in float shade;
uniform vec2 room;
out vec2 print;
out float light;
void main() {
  print = uv;
  light = shade;
  vec2 p = at.xy / room * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, -at.z / 400.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 print;
in float light;
uniform sampler2D ink;
out vec4 color;
void main() {
  vec4 paper = texture(ink, print);
  if (paper.a < 0.02) discard;
  color = vec4(paper.rgb * light, paper.a);
}`

export interface Press {
  /** What is printed on the sheet. */
  print: (sheet: HTMLCanvasElement) => void
  /** Draw it: `points` as x, y, z in pixels of the stage. `null` clears it. */
  draw: (points: Float32Array | null) => void
  free: () => void
}

/** Draws a sheet of paper, every piece of it with its own light. */
export function pressOf(canvas: HTMLCanvasElement, sheet: Sheet, w: number, h: number): Press | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)

  const count = sheet.faces.length
  // x, y, z, u, v, shade
  const data = new Float32Array(count * 6)
  sheet.faces.forEach((p, i) => {
    data[i * 6 + 3] = sheet.flat[p * 2] / sheet.w + 0.5
    data[i * 6 + 4] = sheet.flat[p * 2 + 1] / sheet.h + 0.5
  })
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  for (const [name, size, from] of [
    ['at', 3, 0],
    ['uv', 2, 12],
    ['shade', 1, 20],
  ] as const) {
    const place = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(place)
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, 24, from)
  }
  gl.uniform2f(gl.getUniformLocation(program, 'room'), w, h)
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const texture = gl.createTexture()

  return {
    print(page) {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    },
    draw(points) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      if (!points) return
      for (let f = 0; f < count; f += 3) {
        const [a, b, c] = [sheet.faces[f] * 3, sheet.faces[f + 1] * 3, sheet.faces[f + 2] * 3]
        const [ux, uy, uz] = [points[b] - points[a], points[b + 1] - points[a + 1], points[b + 2] - points[a + 2]]
        const [vx, vy, vz] = [points[c] - points[a], points[c + 1] - points[a + 1], points[c + 2] - points[a + 2]]
        let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
        const long = Math.hypot(nx, ny, nz) * (nz < 0 ? -1 : 1) || 1
        nx /= long
        ny /= long
        nz /= long
        // light from the top left; a flat sheet is exactly its own colour
        const lit = 1 + (nx * -0.42 + ny * -0.6 + nz * 0.68 - 0.68) * 0.72
        const shade = Math.min(1.04, Math.max(0.42, lit))
        for (let k = 0; k < 3; k++) {
          const p = sheet.faces[f + k] * 3
          const at = (f + k) * 6
          data[at] = points[p]
          data[at + 1] = points[p + 1]
          data[at + 2] = points[p + 2]
          data[at + 5] = shade
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, count)
    },
    free() {
      gl.deleteBuffer(buffer)
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
