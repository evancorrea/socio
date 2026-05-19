interface LandingPageProps {
  exiting: boolean;
  onEnter: () => void;
}

const previewNodes = [
  { label: 'You', className: 'self', style: { left: '48%', top: '46%' } },
  { label: 'Maya', className: 'sage', style: { left: '27%', top: '30%', animationDelay: '-1.4s' } },
  { label: 'Jon', className: 'clay', style: { left: '68%', top: '28%', animationDelay: '-2.6s' } },
  { label: 'Rae', className: 'ochre', style: { left: '72%', top: '62%', animationDelay: '-3.7s' } },
  { label: 'Noor', className: 'taupe', style: { left: '31%', top: '67%', animationDelay: '-4.8s' } },
  { label: 'Iris', className: 'sage small-node', style: { left: '18%', top: '52%', animationDelay: '-1.9s' } },
  { label: 'Leo', className: 'clay small-node', style: { left: '82%', top: '45%', animationDelay: '-3s' } },
];

const previewLinks = [
  { className: 'l1' },
  { className: 'l2' },
  { className: 'l3' },
  { className: 'l4' },
  { className: 'l5' },
  { className: 'l6' },
  { className: 'l7' },
];

export default function LandingPage({ exiting, onEnter }: LandingPageProps) {
  return (
    <section className={`landing-page${exiting ? ' exiting' : ''}`}>
      <div className="landing-graph" aria-hidden="true">
        {previewLinks.map(link => <span key={link.className} className={`landing-link ${link.className}`} />)}
        {previewNodes.map(node => (
          <span key={node.label} className={`landing-node ${node.className}`} style={node.style}>
            {node.label}
          </span>
        ))}
      </div>

      <div className="landing-content">
        <p className="landing-kicker">Personal Social Graph</p>
        <h1>Socio</h1>
        <p className="landing-copy">
          Map the people around you, understand the clusters they form, and see the bridge relationships that shape your network.
        </p>
        <button className="landing-cta" onClick={onEnter}>
          Start mapping
        </button>
      </div>
    </section>
  );
}
