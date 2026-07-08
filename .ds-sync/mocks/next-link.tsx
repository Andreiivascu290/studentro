import React from 'react'
type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string | object; children?: React.ReactNode }
export default function Link({ href, children, ...props }: LinkProps) {
  return <a href={typeof href === 'string' ? href : '#'} {...props}>{children}</a>
}
