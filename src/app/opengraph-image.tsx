import { ImageResponse } from 'next/og';

export const alt = 'Done Deal - AI Transaction Coordination for Real Estate';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default share image for every route: text-only, in the site's light palette and brand cyan. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#faf8f5',
          color: '#2c2420',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, color: '#00BEFF', letterSpacing: 2 }}>DONE DEAL</div>
        <div style={{ fontSize: 72, fontWeight: 700, marginTop: 24, lineHeight: 1.1 }}>
          AI Transaction Coordination for Real Estate
        </div>
        <div style={{ fontSize: 36, marginTop: 32, color: '#7a6e63' }}>
          Half the cost of a human TC. Save up to 21 hours per transaction.
        </div>
      </div>
    ),
    size,
  );
}
