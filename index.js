const tag = (exports.tag = Symbol.for('bare.winrt.tag'))
const handle = (exports.handle = Symbol.for('bare.winrt.handle'))

const adopted = Symbol('bare.winrt.adopted')

exports.adopt = function adopt(binding, object, name = 'object') {
  if (object === null) return null

  if (typeof object !== 'object') {
    throw new TypeError(`Expected an object or null for '${name}'`)
  }

  // Objects from other addons have a tag too, but it means something else
  // there. The tag is only ours if our registry maps it back to this object.
  const existingTag = object[tag]

  if (typeof existingTag === 'number' && binding.wrapper(existingTag) === object) return existingTag

  const existing = object[adopted]

  if (existing !== undefined && existing.binding === binding) return existing.tag

  const carrier = object[handle]

  if (carrier === undefined) {
    throw new TypeError('Object does not implement the WinRT handle protocol')
  }

  const adoptedTag = binding.adopt(carrier)

  // Claiming keeps the object alive for as long as the foreign wrapper, and
  // makes our addon hand back that wrapper rather than making a new one.
  const token = binding.claim(adoptedTag, object)

  Object.defineProperty(object, adopted, {
    value: { binding, tag: adoptedTag, token },
    configurable: true
  })

  return adoptedTag
}
