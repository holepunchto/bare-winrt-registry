const test = require('brittle')
const registry = require('.')

// A binding with the registry functions of `registry.h`, so that the
// JavaScript side can be tested without an addon. A handle carries the object
// itself, as a native one does.
function addon() {
  const objects = []
  const wrappers = new Map()

  return {
    tag(object) {
      let tag = objects.indexOf(object)
      if (tag === -1) tag = objects.push(object) - 1
      return tag
    },
    claim(tag, wrapper) {
      if (!wrappers.has(tag)) wrappers.set(tag, wrapper)
      return {}
    },
    wrapper(tag) {
      return wrappers.get(tag) || null
    },
    handle(tag) {
      return { object: objects[tag] }
    },
    adopt(handle) {
      return this.tag(handle.object)
    },
    registrySize() {
      return objects.length
    }
  }
}

test('an object of another addon is adopted once', (t) => {
  const owner = addon()
  const other = addon()

  const object = {}
  const tag = owner.tag(object)

  const wrapper = {
    get [registry.tag]() {
      return tag
    },
    get [registry.handle]() {
      return owner.handle(tag)
    }
  }

  owner.claim(tag, wrapper)

  t.is(registry.adopt(owner, wrapper), tag, 'its own tag in its own addon')

  const adopted = registry.adopt(other, wrapper)

  t.is(other.handle(adopted).object, object, 'the same object in another addon')
  t.is(registry.adopt(other, wrapper), adopted, 'with the same tag again')
})

test('only null stands for nothing', (t) => {
  const binding = addon()

  t.is(registry.adopt(binding, null), null)
  t.exception.all(() => registry.adopt(binding, undefined, 'child'), /'child'/)
  t.exception.all(() => registry.adopt(binding, 42), TypeError)
  t.exception.all(() => registry.adopt(binding, {}), TypeError)
})
