import * as React from 'react';

export type AutomotiveIconProps = React.SVGProps<SVGSVGElement>;

/**
 * Sleek GT Coupe with smart-key wireless mobility arcs (Short-Term Vehicle Hire)
 */
export function RentalCoupeIcon(props: AutomotiveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M15.5 4.2a4.6 4.6 0 0 1 4.3 4.3" strokeOpacity={0.5} />
      <path d="M15.5 6.8a2 2 0 0 1 2 2" strokeOpacity={0.85} />
      <path d="M4.5 16.5H3.3a.8.8 0 0 1-.8-.8v-2.1c0-.8.5-1.5 1.3-1.7l2.3-.6 2.5-3c.5-.6 1.3-1 2.1-1h3.4c.9 0 1.7.4 2.2 1.1l1.8 2.4 1.9.6c.7.2 1.2.9 1.2 1.6v2.7a.8.8 0 0 1-.8.8h-1.2" />
      <path d="M9 16.5h6" />
      <path d="M6.2 11.3h11.3" strokeOpacity={0.45} />
      <path d="M11.8 7.3v4" strokeOpacity={0.45} />
      <circle cx={6.75} cy={16.5} r={2.25} />
      <circle cx={17.25} cy={16.5} r={2.25} />
    </svg>
  );
}

/**
 * Executive front-profile sedan paired with a corporate protection shield (Long-Term Vehicle Leasing)
 */
export function ExecutiveFleetIcon(props: AutomotiveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 15.5v-2.6c0-.8.5-1.5 1.2-1.8l1.3-3.3A2 2 0 0 1 7.4 6.5h4.4" />
      <path d="M4.4 11.2h7.6" strokeOpacity={0.45} />
      <path d="M3 15.5h14.5" />
      <path d="M3.5 15.5v1.8a1 1 0 0 0 1 1H6a1 1 0 0 0 1-1v-1.8" />
      <path d="M13.5 15.5v1.8a1 1 0 0 0 1 1H16a1 1 0 0 0 1-1v-1.8" />
      <path d="M5.5 13.4h2.2" strokeOpacity={0.8} />
      <path
        d="M17.5 3.5l3.8 1.4v3.3c0 2.6-1.6 4.8-3.8 5.8-2.2-1-3.8-3.2-3.8-5.8V4.9l3.8-1.4Z"
        fill="currentColor"
        fillOpacity={0.12}
      />
      <path d="m16 8.3 1.1 1.1 2.1-2.2" />
    </svg>
  );
}

/**
 * Precision engine block with high-voltage diagnostic pulse (Mechanical & Electrical Repairs)
 */
export function EngineDiagnosticsIcon(props: AutomotiveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9 4h5" />
      <path d="M11.5 4v2.5" />
      <path d="M2.8 9.5v5" />
      <path d="M2.8 12h2.7" />
      <path
        d="M5.5 8.5h2.8l1.4-2h4.8l1.4 2H19a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-2.6l-1.4 2H9l-1.5-2H5.5v-8.5Z"
        fill="currentColor"
        fillOpacity={0.08}
      />
      <path d="m12.8 9.5-2 3h2.4l-1.8 3" />
    </svg>
  );
}

/**
 * Drilled performance brake rotor with multi-piston caliper (Periodic Servicing & Maintenance)
 */
export function BrakeServiceIcon(props: AutomotiveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx={11.5} cy={12.5} r={7.5} />
      <circle cx={11.5} cy={12.5} r={2.7} />
      <path
        d="M11.5 7.3v.9M11.5 16.8v.9M6.3 12.5h.9M7.9 8.9l.6.6M7.9 16.1l.6-.6M15.1 16.1l-.6-.6"
        strokeOpacity={0.5}
      />
      <path
        d="M13.2 4.2a9.1 9.1 0 0 1 6.6 6.6c.2.8-.3 1.5-1.1 1.7l-2.1.4a5.1 5.1 0 0 0-3.8-3.8l.4-2.1c.2-.8.9-1.3 1.7-1.1"
        fill="currentColor"
        fillOpacity={0.16}
      />
    </svg>
  );
}

/**
 * Vehicle silhouette framed by precision diagnostic scanner brackets (Comprehensive Vehicle Inspection)
 */
export function ChassisInspectionIcon(props: AutomotiveIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M3 7V5a2 2 0 0 1 2-2h2" strokeOpacity={0.55} />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" strokeOpacity={0.55} />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" strokeOpacity={0.55} />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" strokeOpacity={0.55} />
      <path d="M6.5 12.2 7.8 9a1.6 1.6 0 0 1 1.5-1h5.4a1.6 1.6 0 0 1 1.5 1l1.3 3.2" />
      <rect
        x={6}
        y={12.2}
        width={12}
        height={3.6}
        rx={1.2}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <path d="M7.5 15.8v1.4M16.5 15.8v1.4" />
      <path d="M8.4 14h1.6M14 14h1.6" strokeOpacity={0.8} />
    </svg>
  );
}
