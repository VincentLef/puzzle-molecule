/** The grain of the chalk mockups, for `.chalk` in style.css. Only for drawings that stay still: it is slow to redraw. */
export function Chalk() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="4" xChannelSelector="R" yChannelSelector="G" result="drawn" />
        <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="3" />
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 6 -1.7" result="grain" />
        <feComposite in="drawn" in2="grain" operator="in" />
      </filter>
    </svg>
  );
}
