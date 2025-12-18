import React from 'react';
import { Heart, Github, Twitter } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-white to-orange-50 border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* About */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Gita Vaani
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              Discover timeless wisdom from the Bhagavad Gita. Get personalized
              guidance powered by AI to help you navigate life's challenges.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/"
                  className="text-sm text-gray-600 hover:text-orange-600 transition"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/chat"
                  className="text-sm text-gray-600 hover:text-orange-600 transition"
                >
                  Chat
                </Link>
              </li>
              <li>
                <Link
                  to="/signin"
                  className="text-sm text-gray-600 hover:text-orange-600 transition"
                >
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Connect</h3>
            <p className="text-sm text-gray-600 mb-4">
              Join our community and stay updated with the latest features.
            </p>
            <div className="flex gap-3">
              <a
                href="#"
                className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
              >
                <Github className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"
              >
                <Twitter className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-600">
              © {new Date().getFullYear()} Gita Vaani. All rights reserved.
            </p>
            <p className="text-sm text-gray-600 flex items-center gap-1">
              Made with <Heart className="h-4 w-4 text-red-500 fill-current" />{' '}
              for seekers of wisdom
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
