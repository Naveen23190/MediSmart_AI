import React from 'react'

/**
 * Card3D - a soft, layered 3D card wrapper.
 * Props:
 *  - as: element/component type (default "div")
 *  - glass: apply glassmorphism panel styling
 *  - hover: enable hover lift (default true)
 *  - className: extra classes
 */
export default function Card3D({
  children,
  className = '',
  glass = true,
  hover = true,
  as: Tag = 'div',
  ...rest
}) {
  const base = 'relative rounded-3xl border border-white/40'
  const surface = glass ? 'glass' : 'bg-white'
  const lift = hover ? 'card-3d' : ''

  return (
    <Tag className={`${base} ${surface} ${lift} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
