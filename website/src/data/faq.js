/* The FAQ, kept free of imports so the build-time prerender (scripts/prerender.mjs) can read it in plain Node
   and write it into the static faq.html and its FAQPage structured data. */
export const FAQ = [
  { q: "Windows says \"Windows protected your PC\". Is it safe?", a: "Yes. The installer is not code-signed yet. Click \"More info\", then \"Run anyway\"." },
  { q: "Is this an official Bahria University app?", a: "No. It is an independent student project." },
  { q: "What does it do with my account?", a: "It signs in as you and reads your pages. It changes nothing unless you press Upload, Replace or Delete and confirm." },
  { q: "What happens between semesters?", a: "Alerts pause until your courses appear. Nothing is deleted." },
  { q: "Do I need Google Chrome?", a: "No. Without it, a browser engine is downloaded once." },
  { q: "Which alerts are spoken?", a: "Only assignment reminders. Each alert type can be switched off." },
  { q: "How do alerts reach my phone without an app?", a: "Press Pair a phone, scan the code and tap Allow. On iPhone, add the page to the Home Screen first (iOS 16.4 or newer)." },
  { q: "Which email accounts work?", a: "Any mailbox with SMTP, such as Gmail or Outlook, using an app password." },
  { q: "Does my PC need to be on at 7 PM?", a: "On or asleep. If it was shut down, the check runs when you are back." },
  { q: "Can it alert me while the PC is off?", a: "Yes. Turn on cloud checks in Settings; they run twice a day from your own GitHub account." },
  { q: "Does it show my GPA and CGPA?", a: "Yes, with a calculator to try the grades you expect." },
  { q: "How do I uninstall?", a: "Windows Settings → Apps → Assignment Monitor → Uninstall." },
  { q: "Installer or portable zip?", a: "Take the installer. The zip is the same app with nothing installed." },
  { q: "Where is my data kept?", a: "In %LOCALAPPDATA%\\Assignment Monitor on your PC." },
  { q: "Can I run it from source?", a: "Yes. The README has the steps." },
];
