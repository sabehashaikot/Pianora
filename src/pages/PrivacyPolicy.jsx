import { Shield, Mic, Database, Cloud, Lock, Trash2, Download, Mail } from 'lucide-react';
import Logo from '@/components/Logo';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="mx-auto max-w-2xl px-5 py-8 space-y-8">
        <div className="flex flex-col items-center text-center space-y-3">
          <Logo size="md" />
          <h1 className="font-display text-2xl font-semibold">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: August 2026</p>
        </div>

        <div className="card p-6 space-y-2 bg-primary/5 border-primary/20">
          <p className="text-sm leading-relaxed">
            Pianora ("we", "us", or "our") is a smart practice companion app for piano students.
            This Privacy Policy describes what data we collect, how we use it, and the choices you have.
          </p>
        </div>

        <Section icon={Database} title="1. Data We Collect">
          <SubSection title="Account Data">
            <ul>
              <li><strong>Email address</strong> — used for login, verification, and password reset.</li>
              <li><strong>Password</strong> — hashed and stored securely by our backend platform; we never see your plain-text password.</li>
              <li><strong>Google sign-in</strong> — if you choose to sign in with Google, Google shares your email and basic profile information with Pianora for authentication only.</li>
            </ul>
          </SubSection>

          <SubSection title="Profile Data">
            <ul>
              <li>Display name (username), school grade, years playing piano, skill level</li>
              <li>Whether you take lessons and on what day, typical daily practice time, practice days</li>
              <li>Primary practice goal, profile photo (if you upload one), theme preference</li>
            </ul>
          </SubSection>

          <SubSection title="Practice Data (content you create)">
            <ul>
              <li><strong>Pieces</strong> — titles, composers, key signatures, difficulty, status, goals, teacher notes</li>
              <li><strong>Sections</strong> — names, focus areas, difficulty, practice counts, review schedules</li>
              <li><strong>Practice tasks</strong> — assigned dates, titles, focus, estimated minutes, completion status</li>
              <li><strong>Reflections</strong> — practice date, difficulty level, what was difficult or improved, focus for next time, session minutes</li>
              <li><strong>Goals & events</strong> — recital, competition, audition, and performance dates and details</li>
              <li><strong>Community events</strong> — volunteer performance logs, organization names, hours, descriptions</li>
            </ul>
          </SubSection>

          <SubSection title="Audio Recordings">
            <p>
              When you use the Record &amp; Feedback feature, Pianora records audio of your piano playing using your
              device microphone. The recording happens only when you intentionally press the record button — there
              is no background recording. Before the first recording, the app displays a disclosure explaining how
              your audio is used.
            </p>
            <p>
              The audio file, along with context about the piece (title, composer, difficulty, section name), is
              uploaded to Base44 cloud storage and sent to an AI language model for analysis. The AI generates
              feedback scores (rhythm, timing, note accuracy, tempo stability, overall score) and written coaching
              notes, which are stored in your account. The original audio file is also stored in your account as
              part of your practice history so you can play it back later.
            </p>
            <p>
              The audio file and piece context are retained until you delete the recording or delete your account.
              When you delete your account, all recordings and their associated audio files, scores, and feedback
              are permanently deleted.
            </p>
          </SubSection>
        </Section>

        <Section icon={Cloud} title="2. How We Use Your Data">
          <ul>
            <li>To create and manage your account</li>
            <li>To generate adaptive practice plans tailored to your pieces, goals, and progress</li>
            <li>To analyze your recordings and provide AI-generated feedback</li>
            <li>To track your practice history and progress over time</li>
            <li>To display your community and volunteer performance history</li>
          </ul>
          <p className="text-sm text-muted-foreground mt-2">We do not use your data for advertising. We do not sell your data to third parties.</p>
        </Section>

        <Section icon={Cloud} title="3. Third-Party Services">
          <SubSection title="Base44 Platform">
            <p>
              Pianora is built on the Base44 backend-as-a-service platform. Base44 hosts our database, authentication,
              file storage, and AI integration. Your data — including account credentials, profile information,
              practice data, and audio recordings — is stored on Base44's servers. Data is transmitted over HTTPS.
            </p>
          </SubSection>
          <SubSection title="Google OAuth">
            <p>
              If you choose to sign in with Google, Google shares your email and basic profile information with
              Pianora. We use this only for authentication. Google's use of your data is governed by Google's own
              privacy policy.
            </p>
          </SubSection>
          <SubSection title="AI Language Models">
            <p>
              When you submit a recording for feedback, the audio file and context about your piece are sent to an
              AI language model for analysis via the Base44 platform. Base44 manages the AI integration and
              dynamically selects the model provider. Depending on the request, the provider may be Google (Gemini
              models), OpenAI (GPT models), or Anthropic (Claude models). Your audio file and piece context are
              transmitted to the selected provider solely for the purpose of generating your feedback. Pianora does
              not directly control which provider is chosen for a given request — Base44 makes that selection.
            </p>
            <p className="text-muted-foreground">
              The AI providers used by Base44 are major commercial services whose terms of service are designed for
              general use. Pianora is intended for users 13 and older, consistent with these providers' permitted
              age ranges.
            </p>
          </SubSection>
          <SubSection title="Google Fonts">
            <p>
              Pianora loads fonts (Fraunces, Inter) from Google Fonts. Google may receive your IP address and font
              usage data. See Google's privacy policy for details.
            </p>
          </SubSection>
        </Section>

        <Section icon={Mic} title="4. Microphone Access">
          <p>
            Pianora accesses your device microphone <strong>only</strong> when you use the Record &amp; Feedback feature.
            Before the first recording, the app displays a disclosure explaining that your audio will be recorded,
            uploaded to cloud storage, and sent to an AI model for analysis. The disclosure appears before the
            microphone permission is requested.
          </p>
          <p className="mt-2">
            We do not access your microphone at any other time. We do not record audio in the background or without
            your explicit action.
          </p>
        </Section>

        <Section icon={Lock} title="5. Data Security">
          <ul>
            <li>Passwords are hashed by the Base44 platform — we never store or see plain-text passwords.</li>
            <li>All data is transmitted over HTTPS.</li>
            <li>Each user's data is isolated using row-level security — you can only access your own data, and no other user can access yours.</li>
          </ul>
        </Section>

        <Section icon={Database} title="6. Data Retention">
          <p>
            Your data is retained for as long as your account is active. When you delete your account through the
            in-app deletion flow or the public <Link to="/delete-account" className="text-primary font-semibold underline">Delete Account</Link> page:
          </p>
          <ul>
            <li>All user-generated data (pieces, sections, tasks, reflections, recordings, goals, events, volunteer logs, community events) is deleted.</li>
            <li>All profile information (username, grade, skill level, photo, preferences) is cleared.</li>
            <li>Audio recordings and their associated scores and AI feedback are deleted.</li>
            <li>The deleted account cannot be used to log in to Pianora.</li>
          </ul>
          <div className="mt-3 rounded-2xl bg-secondary/60 border border-border p-4 space-y-2">
            <p className="text-sm">
              <strong>Retention of deleted data:</strong> When you delete your account, your data is moved to a
              recoverable &ldquo;Recently Deleted&rdquo; state for <strong>30 days</strong>, after which it is
              permanently deleted and cannot be restored. Pianora does not maintain separate backups of your data;
              the 30-day recovery window is the only period during which deleted data still exists.
            </p>
            <p className="text-sm">
              <strong>Login credentials retention:</strong> Pianora attempts to fully remove your login identity at the
              same time as your data. If the backend platform does not complete the identity removal, your email and a
              hashed (encrypted) version of your password may remain in the authentication system. These credentials
              cannot be used to log in or access any data, and there is no automatic deletion period for them. To
              ensure complete removal, contact us using the contact information in Section 10 and we will manually
              remove your login identity.
            </p>
            <p className="text-sm">
              <strong>Legal retention:</strong> The platform may retain limited data if required by law or for legal
              claims, only for as long as necessary.
            </p>
          </div>
        </Section>

        <Section icon={Download} title="7. Your Rights — Download & Deletion">
          <ul>
            <li><strong>Download your data:</strong> You can download all your Pianora data as a JSON file at any time from the <Link to="/delete-account" className="text-primary font-semibold underline">Delete Account</Link> page or from within the app (Profile → Account settings → Download my data).</li>
            <li><strong>Delete your account:</strong> You can delete your account and all associated data from within the app (Profile → Delete account) or from the public <Link to="/delete-account" className="text-primary font-semibold underline">Delete Account</Link> page.</li>
            <li><strong>Edit your profile:</strong> You can edit your profile information at any time from within the app.</li>
          </ul>
        </Section>

        <Section icon={Shield} title="8. Children's Privacy">
          <p>
            Pianora is intended for users aged 13 and older. We do not knowingly target or market Pianora to children
            under 13. If we learn that we have collected personal information from a child under 13, we will take
            appropriate steps to delete that information. If you believe a child under 13 has provided personal
            information to Pianora, contact us using the contact information in Section 10 to request deletion.
          </p>
        </Section>

        <Section icon={Shield} title="9. Data We Do NOT Collect">
          <ul>
            <li>We do not collect location data.</li>
            <li>We do not collect device identifiers or device information beyond what the backend platform requires for authentication.</li>
            <li>We do not use advertising SDKs or third-party analytics tracking.</li>
            <li>We do not send push notifications.</li>
            <li>We do not send marketing or promotional emails.</li>
            <li>We do not access your contacts, camera roll, or files beyond the profile photo you explicitly choose to upload.</li>
            <li>We do not access the camera (the profile photo feature uses your device's file picker, which you control).</li>
          </ul>
        </Section>

        <Section icon={Mail} title="10. Contact Us">
          <p>
            For privacy questions, data download requests, or account deletion assistance, contact us through the
            email address listed on Pianora's Google Play Store listing, or through the in-app Profile → Account
            settings screen.
          </p>
        </Section>

        <div className="text-center pt-4 pb-8">
          <Link to="/delete-account" className="btn-ghost text-sm">
            <Trash2 className="w-4 h-4" /> Go to Delete Account page
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid place-items-center w-8 h-8 rounded-xl bg-primary/10 text-primary">
          <Icon className="w-4 h-4" />
        </span>
        <h2 className="font-display text-lg font-semibold">{title}</h2>
      </div>
      <div className="pl-10 space-y-3 text-sm leading-relaxed text-foreground/90">
        {children}
      </div>
    </section>
  );
}

function SubSection({ title, children }) {
  return (
    <div className="space-y-1.5">
      <p className="font-semibold text-sm">{title}</p>
      <div className="space-y-1 text-foreground/80">
        {children}
      </div>
    </div>
  );
}