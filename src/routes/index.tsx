import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header, Footer, profiles, pageHead } from "@/features/tpm/shared";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Saúde em campo", "Acompanhe a saúde e a trajetória de cada atleta em campo."),
  component: Index,
});
function Index() {
  return (
    <div className="entry">
      <Header />
      <main id="main-content" tabIndex={-1} className="entry-main fade-in">
        <div className="entry-intro">
          <h1 className="entry-title" aria-label="TPM">
            <span className="entry-letter-pink">T</span>
            <span className="entry-letter-green">P</span>
            <span className="entry-letter-blue">M</span>
          </h1>
          <h2 className="entry-subtitle" aria-label="Toca Pra Mim">
            <span className="entry-letter-pink">Toca</span>
            <span className="entry-letter-green">Pra</span>
            <span className="entry-letter-blue">Mim</span>
          </h2>
          <p className="entry-tagline">Acompanhe a saúde e a trajetória de cada atleta em campo.</p>
        </div>
        <div className="entry-choice">Escolha seu perfil</div>
        <div className="profile-grid">
          {profiles.map((profile) => (
            <Button
              asChild
              variant="profile"
              key={profile.key}
              className="profile-card whitespace-normal text-left"
              data-profile={profile.key === "medical-physio" ? "health" : profile.key}
            >
              <Link to={profile.path} aria-label={`Entrar como ${profile.label}`}>
                <span className={`profile-icon ${profile.tone}`}>
                  <profile.icon />
                </span>
                <h2>{profile.label}</h2>
                <p>{profile.description}</p>
                <span className="profile-cta">
                  Entrar como {profile.label}
                  <ArrowRight />
                </span>
              </Link>
            </Button>
          ))}
        </div>
        <p className="entry-note">
          <LockKeyhole size={14} />
          Seu cuidado começa com respeito à sua privacidade.
        </p>
      </main>
      <Footer entry />
    </div>
  );
}
