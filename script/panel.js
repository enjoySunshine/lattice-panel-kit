const Module = require("module")
const path = require("path")

const root = path.resolve(__dirname, "..")
const mapped = {
  "@jscad/modeling": path.join(root, "packages/modeling"),
  "@jscad/array-utils": path.join(root, "packages/utils/array-utils"),
  "@jscad/io-utils": path.join(root, "packages/io/io-utils")
}
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (Object.prototype.hasOwnProperty.call(mapped, request)) {
    return resolveFilename.call(this, mapped[request], parent, isMain, options)
  }
  return resolveFilename.call(this, request, parent, isMain, options)
}

const modeling = require("../packages/modeling")
const deserializerPath = require.resolve("../packages/io/dxf-deserializer/index.js")

const dxf = (body) => `0\nSECTION\n2\nENTITIES\n${body}0\nENDSEC\n0\nEOF\n`

const vtx = (x, y, z, flag) => `0\nVERTEX\n70\n${flag}\n10\n${x}\n20\n${y}\n30\n${z}\n`
const face = (a, b, c, d) => `0\nVERTEX\n70\n128\n10\n0\n20\n0\n30\n0\n71\n${a}\n72\n${b}\n73\n${c}\n74\n${d}\n`

const read = (name, body) => {
  delete require.cache[deserializerPath]
  const deserializer = require(deserializerPath)
  try {
    const loaded = deserializer.deserialize({ output: "geometry" }, dxf(body))
    const shape = (Array.isArray(loaded) ? loaded : [loaded]).filter(Boolean)[0]
    const volume = modeling.measurements.measureVolume(shape)
    const area = modeling.measurements.measureArea(shape)
    const box = modeling.measurements.measureBoundingBox(shape)
    console.log(name, volume, area, JSON.stringify(box))
  } catch (e) {
    console.log(name, "ERR")
  }
}

read("单板", `0\nPOLYLINE\n70\n16\n71\n2\n72\n2\n` + vtx(0, 0, 0, 64) + vtx(1, 0, 0, 64) + vtx(0, 1, 0, 64) + vtx(1, 1, 0, 64) + `0\nSEQEND\n`)
read("双板", `0\nPOLYLINE\n70\n16\n71\n2\n72\n3\n` + vtx(0, 0, 0, 64) + vtx(1, 0, 0, 64) + vtx(2, 0, 0, 64) + vtx(0, 1, 0, 64) + vtx(1, 1, 0, 64) + vtx(2, 1, 0, 64) + `0\nSEQEND\n`)
read("立板", `0\nPOLYLINE\n70\n16\n71\n2\n72\n2\n` + vtx(0, 0, 0, 64) + vtx(0, 0, 1, 64) + vtx(0, 1, 0, 64) + vtx(0, 1, 1, 64) + `0\nSEQEND\n`)
const corners = [[1, 1, 1], [2, 1, 1], [2, 2, 1], [1, 2, 1], [1, 1, 2], [2, 1, 2], [2, 2, 2], [1, 2, 2]]
let box = `0\nPOLYLINE\n70\n64\n71\n8\n72\n6\n`
corners.forEach((c) => { box += vtx(c[0], c[1], c[2], 192) })
;[[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4], [4, 8, 5, 1]].forEach((f) => { box += face(...f) })
box += `0\nSEQEND\n`
read("方盒", box)
read("三角", `0\nPOLYLINE\n70\n64\n71\n3\n72\n1\n` + vtx(0, 0, 0, 192) + vtx(4, 0, 0, 192) + vtx(0, 3, 0, 192) + face(1, 2, 3, 0) + `0\nSEQEND\n`)
read("折线", `0\nPOLYLINE\n70\n1\n` + vtx(0, 0, 0, 0) + vtx(10, 0, 0, 0) + vtx(10, 4, 0, 0) + vtx(0, 4, 0, 0) + `0\nSEQEND\n`)
