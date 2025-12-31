import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  MessageSquare,
  Shield,
  BookOpen,
  ArrowRight,
  CheckCircle,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: <MessageSquare className="h-6 w-6" />,
      title: 'AI-Powered Conversations',
      description:
        'Ask questions and receive wisdom from the Bhagavad Gita, explained in modern context.',
    },
    {
      icon: <Globe className="h-6 w-6" />,
      title: 'Multi-Language Support',
      description:
        'Access verses in English, Hindi, and Telugu with AI-powered translations.',
    },
    {
      icon: <BookOpen className="h-6 w-6" />,
      title: 'Authentic Verses',
      description:
        'Get relevant verses in Sanskrit with accurate translations.',
    },
    {
      icon: <Shield className="h-6 w-6" />,
      title: 'Secure & Private',
      description:
        'Your conversations are private and securely stored with encryption.',
    },
  ];

  const benefits = [
    'Personalized spiritual guidance based on your questions',
    'Access to 700+ verses from the Bhagavad Gita',
    'Modern interpretation of ancient wisdom',
    'ChatGPT-like interface for seamless experience',
    'Multi-language support for deeper understanding',
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-peacock-50 via-white to-peacock-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background Decorations */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-peacock-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-peacock-100 text-peacock-700 text-sm font-medium mb-6"
            >
              <Sparkles className="h-4 w-4" />
              <span>Powered by AI & Ancient Wisdom</span>
            </motion.div>

            {/* Main Heading */}
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Resolving Modern Stress Through Timeless Scriptures using gitavani
              <span className="block text-peacock-600 bg-clip-text bg-gradient-to-r from-peacock-500 to-peacock-700">
                Bhagavad Gita
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto leading-relaxed">
              Get personalized spiritual guidance and timeless wisdom to navigate
              life's challenges. Ask questions, explore verses, and grow on your
              journey.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {isAuthenticated ? (
                <Link
                  to="/chat"
                  className="group px-8 py-4 bg-gradient-to-r from-peacock-500 to-peacock-600 hover:from-peacock-600 hover:to-peacock-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition flex items-center gap-2"
                >
                  Start Chatting
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="group px-8 py-4 bg-gradient-to-r from-peacock-500 to-peacock-600 hover:from-peacock-600 hover:to-peacock-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition flex items-center gap-2"
                  >
                    Get Started Free
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition" />
                  </Link>
                  <Link
                    to="/signin"
                    className="px-8 py-4 bg-white hover:bg-gray-50 text-gray-900 rounded-xl font-semibold shadow-md hover:shadow-lg transition border border-gray-200"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>

            {/* Stats */}
            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {[
                { label: 'Verses', value: '700+' },
                { label: 'AI Translations', value: 'Unlimited' },
                { label: 'Languages', value: '3+' },
                { label: 'Always Free', value: '100%' },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.1 }}
                  className="text-center"
                >
                  <div className="text-3xl font-bold text-peacock-600">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              A comprehensive platform to explore and understand the teachings of
              the Bhagavad Gita
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="p-6 rounded-2xl bg-gradient-to-b from-peacock-50 to-white border border-peacock-100 hover:shadow-lg transition"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-peacock-500 to-peacock-600 rounded-xl flex items-center justify-center text-white mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gradient-to-b from-peacock-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Why Choose Gita Vani?
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                More than just a chatbot, Gita Vani is your personal guide to
                understanding and applying the timeless wisdom of the Bhagavad
                Gita in your daily life.
              </p>
              <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                  <motion.li
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <CheckCircle className="h-6 w-6 text-peacock-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{benefit}</span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              <div className="aspect-square rounded-2xl bg-gradient-to-br from-peacock-400 to-peacock-600 shadow-2xl flex items-center justify-center overflow-hidden">
                <div className="text-center p-8">
                  <BookOpen className="h-32 w-32 text-white/80 mx-auto mb-6" />
                  <h3 className="text-3xl font-bold text-white mb-4">
                    700+ Verses
                  </h3>
                  <p className="text-peacock-100 text-lg">
                    Complete Bhagavad Gita with AI-powered insights
                  </p>
                </div>
              </div>
              <div className="absolute -bottom-6 -right-6 w-72 h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-40"></div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {!isAuthenticated && (
        <section className="py-20 bg-gradient-to-r from-peacock-500 to-peacock-600">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-4xl font-bold text-white mb-6">
                Begin Your Journey Today
              </h2>
              <p className="text-xl text-peacock-100 mb-8">
                Join thousands of seekers discovering wisdom and peace through the
                Bhagavad Gita
              </p>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-8 py-4 bg-white text-peacock-600 rounded-xl font-semibold shadow-lg hover:shadow-xl transition hover:scale-105"
              >
                Create Free Account
                <ArrowRight className="h-5 w-5" />
              </Link>
            </motion.div>
          </div>
        </section>
      )}

    </div>
  );
}
