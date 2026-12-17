
import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  CircleHelp,
  FileText,
  FolderKanban,
  ListChecks,
  Mail,
  Sparkles,
  X,
  Copy,
  CheckCheck,
  LockKeyhole,
} from "lucide-react";
import { SignInButton, SignUpButton } from "@clerk/react";
import ParticleBackground from "./ParticleBackground";
import Reveal from "./Reveal";

const TEAM_CONTACTS = [
  {
    name: "Dwaipayan Barui",
    role: "Backend & REST APIs",
    email: "dwaipayanbarui99209@gmail.com",
  },
  {
    name: "Rounak Dasgupta",
    role: "Frontend & UI/UX",
    email: "rounakdgp2006@gmail.com",
  },
  {
    name: "Swagata Debnath",
    role: "Full-Stack & Integration",
    email: "debnathswagata2005@gmail.com",
  },
  {
    name: "Saket Gobindam Shaw",
    role: "AI Integration & QA",
    email: "saketgshaw1402@gmail.com",
  },
];

const steps = [
  {
    number: "01",
    title: "Import client requests",
    description:
      "Connect Gmail, then choose the client emails you want to bring into BriefReady.",
    icon: Mail,
  },
  {
    number: "02",
    title: "Analyse a project",
    description:
      "Run an analysis on an individual request to organise its overview and requirements.",
    icon: Sparkles,
  },
  {
    number: "03",
    title: "Find what is missing",
    description:
      "See unclear or unanswered details before they become project assumptions.",
    icon: CircleHelp,
  },
  {
    number: "04",
    title: "Prepare with clarity",
    description:
      "Use the analysis to shape a more informed response and project brief.",
    icon: FileText,
  },
];

const features = [
  {
    number: "A",
    title: "Bring in the right emails",
    description:
      "Select specific Gmail messages and keep each request attached to its own project.",
    icon: Mail,
  },
  {
    number: "B",
    title: "Understand the request",
    description:
      "Review an AI-assisted project overview grounded in the email you imported.",
    icon: Sparkles,
  },
  {
    number: "C",
    title: "Surface missing details",
    description:
      "Spot unanswered questions and requirements that need client clarification.",
    icon: ListChecks,
  },
  {
    number: "D",
    title: "Keep work organised",
    description:
      "Track project status, analysis and source material from one dashboard.",
    icon: FolderKanban,
  },
];

function Brand() {
  return (
    <a className="landing-brand" href="#top" aria-label="BriefReady home">
      <span className="brand-badge">
        <img src="/brand/briefready-icon-color.svg" alt="" />
      </span>
      <span>BriefReady</span>
    </a>
  );
}

function GetStartedButton({ className = "" }) {
  return (
    <SignUpButton mode="modal">
      <button
        className={`landing-cta-button${className ? ` ${className}` : ""}`}
        type="button"
      >
        Get Started <ArrowRight size={16} aria-hidden="true" />
      </button>
    </SignUpButton>
  );
}

function HeroAnalysisPreview() {
  return (
    <div
      className="hero-product-wrap"
      aria-label="Example project analysis preview"
    >
      <div className="hero-preview-caption">
        <span className="preview-live-dot" />
        Example project analysis
      </div>

      <article className="hero-analysis-card">
        <header className="preview-window-bar">
          <div className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <span>briefready / project analysis</span>
          <span className="preview-tag">EXAMPLE</span>
        </header>

        <div className="hero-preview-content">
          <section className="request-panel">
            <div className="preview-section-label">
              <Mail size={14} /> CLIENT REQUEST
            </div>
            <h2>Website refresh and launch</h2>
            <p className="request-sender">
              From Jordan Lee <span>· Northstar Studio</span>
            </p>
            <p className="request-excerpt">
              “We’re looking for a refreshed site that explains our new service
              and gives prospective clients a clear way to get in touch…”
            </p>
            <div className="request-footer">
              <span>Imported from Gmail</span>
              <span>Project source · 1 email</span>
            </div>
          </section>

          <section className="analysis-panel">
            <div className="preview-section-label">
              <Sparkles size={14} /> PROJECT OVERVIEW
            </div>
            <p className="overview-copy">
              Refresh Northstar Studio’s website to present its new service and
              guide prospective clients toward an enquiry.
            </p>
            <div className="requirements-heading">
              <span>Needs clarification</span>
              <span className="requirements-count">3</span>
            </div>
            <ul className="requirement-list">
              <li><span /> Target launch date</li>
              <li><span /> Pages and deliverables</li>
              <li><span /> Budget or project range</li>
            </ul>
            <div className="analysis-footer">
              <span className="status-indicator" />
              Analysis ready for review
              <ArrowDownRight size={15} />
            </div>
          </section>
        </div>
      </article>

      <div className="preview-index">
        <span>01</span> FROM INBOX TO CLEAR NEXT STEPS
      </div>
    </div>
  );
}

function DashboardPreview() {
  const projects = [
    {
      name: "Website refresh",
      client: "Northstar Studio",
      status: "Needs clarification",
      type: "attention",
    },
    {
      name: "Brand identity",
      client: "Form & Field",
      status: "Ready for brief",
      type: "ready",
    },
    {
      name: "Product launch page",
      client: "Juniper Works",
      status: "Not analysed",
      type: "draft",
    },
  ];

  return (
    <div
      className="dashboard-preview"
      aria-label="Illustrative BriefReady dashboard"
    >
      <div className="dashboard-preview-topbar">
        <Brand />
        <div className="preview-search">
          ⌕ <span>Search projects or clients...</span>
        </div>
        <span className="preview-import-button">
          <Mail size={13} /> Import from Gmail
        </span>
        <span className="preview-avatar">JL</span>
      </div>

      <div className="dashboard-preview-body">
        <div className="preview-greeting-row">
          <div>
            <p>Good morning</p>
            <span>Here’s an overview of your client requests.</span>
          </div>
          <span className="sample-label">ILLUSTRATIVE EXAMPLE</span>
        </div>

        <div className="preview-stat-grid">
          <div>
            <span>Total projects</span>
            <strong>08</strong>
            <small>Across active requests</small>
          </div>
          <div>
            <span>Needs attention</span>
            <strong>03</strong>
            <small>Clarification needed</small>
          </div>
          <div>
            <span>Ready for brief</span>
            <strong>02</strong>
            <small>Analysis reviewed</small>
          </div>
        </div>

        <div className="preview-projects">
          <div className="preview-projects-heading">
            <strong>All projects</strong>
            <span>All&nbsp; Not analysed&nbsp; Ready for brief</span>
          </div>

          <div className="preview-table">
            <div className="preview-table-head">
              <span>PROJECT</span>
              <span>CLIENT</span>
              <span>ANALYSIS STATUS</span>
            </div>

            {projects.map((project) => (
              <div className="preview-table-row" key={project.name}>
                <strong>{project.name}</strong>
                <span>{project.client}</span>
                <span className={`preview-status ${project.type}`}>
                  {project.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="preview-insight">
          <div className="preview-insight-icon">
            <ListChecks size={17} />
          </div>
          <div>
            <span>PRIORITY PROJECT · NORTHSTAR STUDIO</span>
            <strong>Website refresh</strong>
            <p>
              Overview prepared. Confirm launch timing, page scope and budget
              with the client.
            </p>
          </div>
          <span className="preview-insight-count">3 open details</span>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [showContactModal, setShowContactModal] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);

  const DEMO_EMAIL = "demouser1212006@gmail.com";
  const DEMO_PASSWORD = "*Rounak2006#";

  const [copiedField, setCopiedField] = useState("");

  const handleCopy = async (value, field) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);

      setTimeout(() => {
        setCopiedField("");
      }, 2000);
    } catch (error) {
      console.error("Failed to copy credential:", error);
    }
  };

  useEffect(() => {
    if (!showDemoModal) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowDemoModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showDemoModal]);

  const handleOpenContact = (e) => {
    e.preventDefault();
    setShowContactModal(true);
  };

  return (
    <main className="landing-page" id="top">
      <ParticleBackground />

      <div className="landing-content">
        <header className="landing-nav">
          <div className="landing-nav-inner">
            <Brand />

            <nav className="landing-nav-links" aria-label="Main navigation">
              <a href="#product">Product</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#contact" onClick={handleOpenContact}>
                Contact
              </a>
            </nav>

            <div className="landing-nav-actions">
              <button
                className="landing-demo-link"
                type="button"
                onClick={() => setShowDemoModal(true)}
                aria-haspopup="dialog"
                aria-expanded={showDemoModal}
              >
                Try Demo
              </button>

              <SignInButton mode="modal">
                <button className="landing-signin" type="button">
                  Sign in
                </button>
              </SignInButton>

              <GetStartedButton className="landing-cta-small" />
            </div>
          </div>
        </header>

        <section
          className="landing-hero landing-container"
          aria-labelledby="landing-title"
        >
          <div className="hero-copy">
            <p className="landing-eyebrow">
              <span /> A smarter way to manage client requests
            </p>

            <h1 id="landing-title">
              Turn client requests into <em>clear project briefs.</em>
            </h1>

            <p className="hero-description">
              BriefReady helps freelancers understand what clients really need.
              Import project requests from Gmail, let AI identify missing
              details, and prepare clearer responses before starting work.
            </p>

            <div className="hero-actions hero-actions-inline">
              <a
                className="landing-cta-button landing-extension-button hero-action-button"
                href="/briefready-extension.zip"
                download
              >
                Download Extension
                <ArrowRight size={16} aria-hidden="true" />
              </a>

              <GetStartedButton className="hero-action-button" />

              <a
                className="landing-cta-button hero-action-button hero-how-it-works-button"
                href="#how-it-works"
              >
                See How It Works <ArrowDownRight size={16} aria-hidden="true" />
              </a>
            </div>

            <div className="hero-proofline">
              <Check size={15} />
              You choose what to import. You decide what to do next.
            </div>
          </div>

          <HeroAnalysisPreview />
        </section>

        <div className="landing-divider landing-container">
          <span>FROM CLIENT EMAIL TO PROJECT CLARITY</span>
        </div>

        <Reveal
          as="section"
          className="landing-section landing-container"
          id="how-it-works"
        >
          <div className="section-intro">
            <p className="landing-eyebrow">
              <span /> A clearer starting point
            </p>
            <h2>Four steps between an email and a better brief.</h2>
            <p>
              Keep the client’s request intact while making its important
              details easier to work with.
            </p>
          </div>

          <div className="workflow-grid">
            {steps.map(({ number, title, description, icon: Icon }, index) => (
              <article className="workflow-step" key={number}>
                <div className="workflow-step-top">
                  <span>{number}</span>
                  <Icon size={18} />
                </div>

                {index < steps.length - 1 && (
                  <div className="workflow-connector" aria-hidden="true" />
                )}

                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal
          as="section"
          className="landing-section landing-container features-section"
          id="product"
        >
          <div className="section-intro section-intro-row">
            <div>
              <p className="landing-eyebrow">
                <span /> Built around the work
              </p>
              <h2>Useful detail, without losing the original request.</h2>
            </div>

            <p>
              BriefReady keeps the source email, project context and analysis
              together so you can make the call.
            </p>
          </div>

          <div className="feature-grid">
            {features.map(({ number, title, description, icon: Icon }) => (
              <article className="feature-card" key={number}>
                <div className="feature-card-top">
                  <span>{number}</span>
                  <Icon size={18} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal
          as="section"
          className="landing-section landing-container preview-section"
        >
          <div className="section-intro preview-intro">
            <p className="landing-eyebrow">
              <span /> Your work, in context
            </p>
            <h2>See the whole request. Know what needs attention.</h2>
            <p>
              Keep imported projects organised and bring the most important
              unanswered details into view.
            </p>
          </div>

          <DashboardPreview />
        </Reveal>

        <Reveal
          as="section"
          className="closing-section landing-container"
          id="contact"
        >
          <div className="closing-rule">
            <span />
          </div>

          <div>
            <p className="landing-eyebrow">
              <span /> A more thoughtful way to begin
            </p>
            <h2>Start every project with clarity.</h2>
            <p>Understand the request before you start the work.</p>
          </div>

          <GetStartedButton />
        </Reveal>

        <footer className="landing-footer landing-container">
          <Brand />

          <nav aria-label="Footer navigation">
            <a href="#product">Product</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#contact" onClick={handleOpenContact}>
              Contact
            </a>
          </nav>

          <span>© {new Date().getFullYear()} BriefReady</span>
        </footer>
      </div>

      {/* DEMO CREDENTIALS MODAL */}
      {showDemoModal && (
        <div
          className="demo-modal-overlay"
          onClick={() => setShowDemoModal(false)}
          role="presentation"
        >
          <section
            className="demo-modal-card"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-modal-title"
          >
            <button
              className="demo-modal-back"
              type="button"
              onClick={() => setShowDemoModal(false)}
              aria-label="Close demo modal"
            >
              <X size={18} />
            </button>

            <div className="demo-modal-icon">
              <LockKeyhole size={22} />
            </div>

            <h2 id="demo-modal-title">Welcome to BriefReady Demo</h2>

            <p className="demo-intro">
              Explore BriefReady using the demo account credentials below.
            </p>

            <div className="demo-credentials">
              <div className="demo-credential-field">
                <label>Email Address</label>

                <div className="demo-credential-value">
                  <span>{DEMO_EMAIL}</span>

                  <button
                    type="button"
                    onClick={() => handleCopy(DEMO_EMAIL, "email")}
                    aria-label="Copy email"
                  >
                    {copiedField === "email" ? (
                      <CheckCheck size={17} />
                    ) : (
                      <Copy size={17} />
                    )}
                  </button>
                </div>

                {copiedField === "email" && (
                  <small>Copied to clipboard!</small>
                )}
              </div>

              <div className="demo-credential-field">
                <label>Password</label>

                <div className="demo-credential-value">
                  <span>{DEMO_PASSWORD}</span>

                  <button
                    type="button"
                    onClick={() => handleCopy(DEMO_PASSWORD, "password")}
                    aria-label="Copy password"
                  >
                    {copiedField === "password" ? (
                      <CheckCheck size={17} />
                    ) : (
                      <Copy size={17} />
                    )}
                  </button>
                </div>

                {copiedField === "password" && (
                  <small>Copied to clipboard!</small>
                )}
              </div>
            </div>

            <SignInButton mode="modal">
              <button
                className="demo-login-button"
                type="button"
                onClick={() => setShowDemoModal(false)}
              >
                Login to Demo
                <ArrowRight size={17} />
              </button>
            </SignInButton>

            <p className="demo-modal-footer">
              Use these credentials to sign in to your demo account.
            </p>
          </section>
        </div>
      )}

      {/* CONTACT MODAL */}
      {showContactModal && (
        <div
          className="contact-modal-overlay"
          onClick={() => setShowContactModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <div
            className="contact-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="contact-modal-header">
              <h3 id="contact-modal-title">Team BriefReady</h3>

              <button
                type="button"
                className="contact-close-btn"
                onClick={() => setShowContactModal(false)}
                aria-label="Close contact modal"
              >
                <X size={16} />
              </button>
            </div>

            <p className="contact-modal-sub">
              Have questions or feedback? Reach out directly to our team.
            </p>

            <div className="contact-team-list">
              {TEAM_CONTACTS.map((member) => (
                <div key={member.email} className="contact-member-row">
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.role}</span>
                  </div>
                  <a href={`mailto:${member.email}`}>{member.email}</a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
