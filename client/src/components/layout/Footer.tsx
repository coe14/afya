import { Link } from 'react-router-dom';
import { paths } from '../../routes/paths';
import { BrandLogo } from '../ui/BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();

interface FooterProps {
  isAuthenticated?: boolean;
}

export function Footer({ isAuthenticated = false }: FooterProps) {
  return (
    <footer className="bg-forest text-cream">
      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.15fr]">
          {/* Brand & Mission */}
          <div>
            <Link to={paths.landing} className="inline-flex items-center rounded-lg focus-visible:outline-offset-4">
              <BrandLogo variant="dark" size="sm" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#c7d3ca]">
              Licensed doctors, nurses, and physiotherapists delivering credential-verified medical care in the comfort
              of your home.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-3 py-1 text-xs font-medium text-gold-soft">
              Verified clinicians • Transparent scheduling
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.08em] text-gold-soft">Explore</h3>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm text-[#d9e3db]">
              <li>
                <a href="#services" className="transition-colors hover:text-gold-soft">
                  Our Services
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-gold-soft">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#why-choose" className="transition-colors hover:text-gold-soft">
                  Why AfyaHomeCare
                </a>
              </li>
              <li>
                <a href="#roles" className="transition-colors hover:text-gold-soft">
                  Care Pathways
                </a>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.08em] text-gold-soft">Get Started</h3>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm text-[#d9e3db]">
              <li>
                <Link to={paths.login} className="transition-colors hover:text-gold-soft">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to={`${paths.register}?role=patient`} className="transition-colors hover:text-gold-soft">
                  Patient registration
                </Link>
              </li>
              <li>
                <Link to={`${paths.register}?role=provider`} className="transition-colors hover:text-gold-soft">
                  Provider registration
                </Link>
              </li>
              {isAuthenticated && (
                <li>
                  <Link to={paths.dashboard} className="transition-colors hover:text-gold-soft">
                    Open Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Contact & Service Area */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.08em] text-gold-soft">
              Contact &amp; Coverage
            </h3>
            <dl className="mt-4 flex flex-col gap-3 text-sm text-[#d9e3db]">
              <div>
                <dt className="text-xs text-[#a9baae]">Care coordination</dt>
                <dd className="mt-0.5">
                  <a href="mailto:care@afyahomecare.com" className="transition-colors hover:text-gold-soft">
                    care@afyahomecare.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#a9baae]">Phone support</dt>
                <dd className="mt-0.5">
                  <a href="tel:+251911234567" className="transition-colors hover:text-gold-soft">
                    +251 911 234 567
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#a9baae]">Service area</dt>
                <dd className="mt-0.5 text-[#c7d3ca]">Addis Ababa &amp; surrounding metro neighborhoods</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-cream/15 pt-6 text-xs text-[#b5c4b9] md:flex-row md:items-center">
          <p>&copy; {CURRENT_YEAR} AfyaHomeCare. All rights reserved. • Mon–Sun 7:00 AM – 9:00 PM</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Developed by Rehima</span>
            <span aria-hidden="true" className="text-cream/35">
              •
            </span>
            <span>
              To contact:{' '}
              <a
                href="mailto:rehimayesuf49@gmail.com"
                className="font-medium text-gold-soft underline-offset-4 transition-colors hover:text-cream hover:underline"
              >
                rehimayesuf49@gmail.com
              </a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
