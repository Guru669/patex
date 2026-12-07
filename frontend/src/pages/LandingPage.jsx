import Navbar from '../components/landing/Navbar';
import HeroSection from '../components/landing/HeroSection';
import TrustStrip from '../components/landing/TrustStrip';
import FeatureSection from '../components/landing/FeatureSection';
import ProductShowcase from '../components/landing/ProductShowcase';
import BusinessInsights from '../components/landing/BusinessInsights';
import WorkflowSection from '../components/landing/WorkflowSection';
import WhyPatex from '../components/landing/WhyPatex';
import FinalCTA from '../components/landing/FinalCTA';
import Footer from '../components/landing/Footer';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0B1220] font-sans antialiased text-slate-100 selection:bg-[#14B8A6] selection:text-white">
      <Navbar />
      <main>
        <HeroSection />
        <TrustStrip />
        <FeatureSection />
        <ProductShowcase />
        <BusinessInsights />
        <WorkflowSection />
        <WhyPatex />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
