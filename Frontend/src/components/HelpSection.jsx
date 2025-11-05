import Button from "./Button";
import Card from "./Card";
import { useNavigate } from "react-router-dom";

function QA({ q, a }) {
  return (
    <details className="group rounded-xl border border-slate-200 p-4 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between">
        <h3 className="font-medium text-slate-900">{q}</h3>
        <span className="ml-4 text-slate-500 group-open:rotate-180 transition">⌄</span>
      </summary>
      <div className="mt-3 text-sm text-slate-700">{a}</div>
    </details>
  );
}

export default function HelpSection() {
  const navigate = useNavigate();

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Help & Support</h1>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="p-4">
          <div className="text-sm text-slate-600">New applicant?</div>
          <div className="font-semibold mt-1">Start a fresh application</div>
          <Button className="mt-3" onClick={() => navigate("/apply")}>Apply Online</Button>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-600">Already applied?</div>
          <div className="font-semibold mt-1">Check real-time status</div>
          <Button className="mt-3" onClick={() => navigate("/track")}>Track Status</Button>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-600">Passport expiring?</div>
          <div className="font-semibold mt-1">Renew your passport</div>
          <Button className="mt-3" onClick={() => navigate("/renew")}>Renew Passport</Button>
        </Card>
      </div>

      {/* FAQs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <QA
            q="How do I verify my email and mobile with OTP?"
            a={
              <>
                In Step 1 of the Apply/Renew wizard, enter your email & mobile and
                click <em>Send OTP</em>. For the demo, use code <strong>123456</strong> and
                press <em>Verify &amp; Continue</em>.
              </>
            }
          />
          <QA
            q="What documents do I need to upload?"
            a={
              <>
                Typically: NIC (front & back), Birth Certificate, passport photo, and the K-35A form.
                Files can be PDF or JPG/PNG (photo must be JPG/PNG). Max 10MB each.
              </>
            }
          />
          <QA
            q="How do I pay the fee?"
            a={
              <>
                In Step 5, click <em>Go to Payment Page</em>. You can pay with Visa, Mastercard,
                or LankaPay (any Sri Lankan bank card). Once successful, you’ll be returned to
                the Apply page showing a green “Payment received”.
              </>
            }
          />
          <QA
            q="Can I change my appointment after booking?"
            a="Yes. Revisit Step 6 in your application, pick a new date and time, and save."
          />
          <QA
            q="Where can I see my reference ID?"
            a="On the final Review step and after submission in the success alert. You can also see it under Track Status."
          />
        </div>

        {/* Contact */}
        <div>
          <Card className="p-5">
            <h2 className="font-semibold text-slate-900">Contact & Hours</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li>🏢 “Suhurupaya”, Sri Subhuthipura Rd, Battaramulla</li>
              <li>☎ +94 11 532 9000</li>
              <li>🕒 Mon–Fri, 8:30 AM – 4:15 PM</li>
              <li>📧 info@immigration.gov.lk</li>
            </ul>
            <Button
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700"
              onClick={() => window.open("https://www.immigration.gov.lk/", "_blank")}
            >
              Visit Official Website
            </Button>
          </Card>

          <Card className="p-5 mt-4">
            <h2 className="font-semibold text-slate-900">Need more help?</h2>
            <p className="mt-2 text-sm text-slate-700">
              If you’re stuck on a particular step, open Apply/Renew and use the Back/Next
              buttons to review fields marked in red. Ensure files are the correct type and size.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
