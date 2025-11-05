import Card from "./Card";
import Button from "./Button";

export default function ContactSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-bold mb-6">Contact Us</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* --- Left : info --- */}
        <div className="space-y-4">
          <p className="text-slate-700">
            For inquiries about passport applications, renewals, or appointment scheduling,
            please contact the <strong>Department of Immigration &amp; Emigration – Sri Lanka</strong>.
          </p>

          <ul className="space-y-2 text-slate-700 text-sm">
            <li><span className="font-semibold">🏢 Address:</span> “Suhurupaya”, Sri Subhuthipura Road, Battaramulla 10120, Sri Lanka</li>
            <li><span className="font-semibold">☎ Phone:</span> +94 11 532 9000 / 532 9200</li>
            <li><span className="font-semibold">📧 Email:</span> info@immigration.gov.lk</li>
            <li><span className="font-semibold">🕒 Office Hours:</span> Mon–Fri  8:30 AM – 4:15 PM</li>
          </ul>

          <div className="mt-6">
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() =>
                window.open("https://www.immigration.gov.lk/", "_blank")
              }
            >
              Visit Official Website
            </Button>
          </div>

          
        </div>

        {/* --- Right : embedded map --- */}
        <Card className="overflow-hidden ring-1 ring-black/10">
          <iframe
            title="Department of Immigration & Emigration Map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d63399.57517937923!2d79.8688317!3d6.8994308!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ae25bcf1ee99a1b%3A0x68721a3d5d67d8b5!2sDepartment%20of%20Immigration%20and%20Emigration!5e0!3m2!1sen!2slk!4v1709372823456!5m2!1sen!2slk"
            width="100%"
            height="420"
            style={{ border: 0 }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </Card>
      </div>

      {/* --- Contact form --- */}
      <div className="mt-12">
        <h2 className="text-xl font-semibold mb-3">Send us a Message</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            alert("Your message has been sent successfully!");
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl"
        >
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-indigo-300 outline-none"
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-indigo-300 outline-none"
              placeholder="you@example.com"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">Message</label>
            <textarea
              required
              rows="5"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-indigo-300 outline-none"
              placeholder="Enter your question or feedback here"
            ></textarea>
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <Button className="bg-indigo-600 hover:bg-indigo-700">Send Message</Button>
          </div>
        </form>
      </div>
    </section>
  );
}
