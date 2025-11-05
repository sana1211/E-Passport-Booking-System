import { useNavigate } from "react-router-dom";
import Button from "./Button";
import Card from "./Card";

function ActionTile({ title, desc, cta, onClick, icon = "↗" }) {
  return (
    <Card className="flex flex-col gap-3 hover:shadow-lg transition">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-700 grid place-items-center text-lg">
          {icon}
        </div>
        <h3 className="text-lg font-bold">{title}</h3>
      </div>
      <p className="text-slate-600 text-sm">{desc}</p>
      <div className="mt-auto">
        <Button onClick={onClick}>{cta}</Button>
      </div>
    </Card>
  );
}

export default function ServicesSection() {
  const navigate = useNavigate();

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h2 className="text-2xl font-bold mb-6">Our Services</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ActionTile
          title="Apply Online"
          desc="Start a new passport application and submit details securely."
          cta="Apply Now"
          icon="📝"
          onClick={() => navigate("/apply")}
        />
        <ActionTile
          title="Book Appointment"
          desc="Choose a date & time for biometrics at the nearest office."
          cta="Book Now"
          icon="📅"
          onClick={() => navigate("/book")}
        />
        <ActionTile
          title="Track Status"
          desc="Check the real-time progress of your application or appointment."
          cta="Track"
          icon="📦"
          onClick={() => navigate("/track")}
        />
        <ActionTile
          title="Re-New Passport"
          desc="Renew your passport before it expires or after expiry."
          cta="Renew"
          icon="🔄"
          onClick={() => navigate("/renew")}
        />
      </div>
    </section>
  );
}
