import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Shield,
  Clock,
  Users,
  Activity,
  Calendar,
  FileText,
  Package,
  BarChart3,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  Menu,
  X,
  Star,
  Award,
  Stethoscope,
  Pill,
  Microscope,
  Baby,
  Bone,
  Brain,
  CheckCircle,
  UserPlus,
  ArrowRight,
  XCircle,
  Send,
  Loader2,
} from 'lucide-react';
import Button from '../components/Button';
import { ROUTES } from '../constants';
import { saveContactMessage } from '../services/authService';

interface Service {
  icon: typeof Heart;
  title: string;
  desc: string;
  fullDesc: string;
  features: string[];
  benefits: string[];
  color: string;
  bg: string;
}

const SERVICES: Service[] = [
  {
    icon: Heart,
    title: 'Cardiology',
    desc: 'Advanced cardiac care with state-of-the-art diagnostic technology.',
    fullDesc: 'Our Cardiology department provides comprehensive cardiac care with the latest in diagnostic imaging and treatment technologies. Our team of cardiologists specializes in interventional cardiology, electrophysiology, and heart failure management.',
    features: ['ECG & Echocardiography', 'Cardiac Catheterization', 'Pacemaker Implantation', 'Heart Failure Clinic', 'Preventive Cardiology'],
    benefits: ['Early detection of heart disease', 'Personalized treatment plans', '24/7 emergency cardiac care', 'Post-operative rehabilitation'],
    color: 'text-red-500',
    bg: 'bg-red-50'
  },
  {
    icon: Brain,
    title: 'Neurology',
    desc: 'Comprehensive neurological care for complex brain and spine conditions.',
    fullDesc: 'Our Neurology department offers specialized care for all neurological conditions, from headaches to complex neurodegenerative diseases. We use advanced neuroimaging and electrophysiological studies for accurate diagnosis.',
    features: ['EEG & EMG Testing', 'Stroke Unit', 'Movement Disorder Clinic', 'Epilepsy Monitoring', 'Memory Clinic'],
    benefits: ['Rapid stroke response team', 'Multidisciplinary approach', 'Advanced neuro-rehabilitation', 'Family support programs'],
    color: 'text-purple-500',
    bg: 'bg-purple-50'
  },
  {
    icon: Bone,
    title: 'Orthopedics',
    desc: 'Expert bone and joint care with minimally invasive surgical options.',
    fullDesc: 'The Orthopedics department specializes in treating musculoskeletal conditions with both surgical and non-surgical approaches. Our surgeons are experts in joint replacement, sports medicine, and trauma care.',
    features: ['Joint Replacement Surgery', 'Arthroscopy', 'Spine Surgery', 'Sports Medicine', 'Fracture Care'],
    benefits: ['Minimally invasive techniques', 'Faster recovery times', 'Sports injury rehabilitation', 'Customized physiotherapy'],
    color: 'text-blue-500',
    bg: 'bg-blue-50'
  },
  {
    icon: Baby,
    title: 'Pediatrics',
    desc: 'Specialized healthcare for infants, children, and adolescents.',
    fullDesc: 'Our Pediatrics department provides comprehensive healthcare for children from birth through adolescence. Our pediatricians are trained to handle everything from routine check-ups to complex pediatric conditions.',
    features: ['Well-Child Checkups', 'Vaccination Programs', 'Pediatric Emergency', 'Neonatal Intensive Care', 'Child Development Center'],
    benefits: ['Child-friendly environment', 'Family-centered care', 'Developmental assessments', 'Parent education programs'],
    color: 'text-green-500',
    bg: 'bg-green-50'
  },
  {
    icon: Microscope,
    title: 'Pathology',
    desc: 'Advanced laboratory diagnostics for accurate disease detection.',
    fullDesc: 'Our Pathology department provides essential diagnostic services using state-of-the-art laboratory equipment. We offer a complete range of tests from routine blood work to specialized molecular diagnostics.',
    features: ['Clinical Biochemistry', 'Hematology', 'Microbiology', 'Histopathology', 'Molecular Diagnostics'],
    benefits: ['Quick turnaround times', 'Accurate results', 'Home sample collection', 'Online report access'],
    color: 'text-yellow-600',
    bg: 'bg-yellow-50'
  },
  {
    icon: Pill,
    title: 'Pharmacy',
    desc: 'Comprehensive in-house pharmacy with personalized medication management.',
    fullDesc: 'Our 24/7 Pharmacy provides comprehensive pharmaceutical services including prescription dispensing, medication counseling, and IV admixture preparation. Our pharmacists work closely with doctors to ensure optimal medication therapy.',
    features: ['24/7 Dispensing', 'Medication Counseling', 'IV Admixtures', 'Drug Interaction Checks', 'Generic Alternatives'],
    benefits: ['Convenient in-house service', 'Expert pharmacist consultation', 'Affordable pricing', 'Emergency medication supply'],
    color: 'text-teal-500',
    bg: 'bg-teal-50'
  },
];

const FEATURES = [
  { icon: Calendar, title: 'Smart Scheduling', desc: 'Intelligent appointment booking that eliminates conflicts and reduces wait times.' },
  { icon: FileText, title: 'Digital Records', desc: 'Secure electronic medical records with complete patient history at your fingertips.' },
  { icon: Package, title: 'Inventory Control', desc: 'Real-time medication and supply tracking with automated low-stock alerts.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'Comprehensive operational and financial reports for informed decision-making.' },
  { icon: Shield, title: 'Enterprise Security', desc: 'RBAC with AES-256 encryption, audit logs, and HTTPS enforcement throughout.' },
  { icon: Activity, title: 'Real-time Updates', desc: 'Live appointment status, inventory counts, and billing updates across all departments.' },
];

const STATS = [
  { value: '15+', label: 'Years of Excellence' },
  { value: '50,000+', label: 'Patients Served' },
  { value: '120+', label: 'Specialist Doctors' },
  { value: '99.9%', label: 'System Uptime' },
];

const TESTIMONIALS = [
  { name: 'Dr. Ayesha Khan', role: 'Chief Medical Officer', text: 'Subhan Care HMS has revolutionized how we manage patient care. The system is intuitive and has cut our administrative overhead by 60%.', rating: 5 },
  { name: 'Muhammad Usman', role: 'Hospital Administrator', text: 'The real-time reporting and billing features have given us complete visibility into our operations. Outstanding platform.', rating: 5 },
  { name: 'Fatima Malik', role: 'Head Receptionist', text: 'Booking appointments used to take minutes. Now it takes seconds. Our patients are much happier with reduced wait times.', rating: 5 },
];

function ServiceModal({ service, onClose }: { service: Service | null; onClose: () => void }) {
  if (!service) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 transition-colors z-10"
        >
          <XCircle size={24} className="text-slate-500" />
        </button>

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-14 h-14 ${service.bg} rounded-xl flex items-center justify-center`}>
              <service.icon size={28} className={service.color} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">{service.title}</h2>
              <p className="text-slate-500 text-sm">Department Overview</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-slate-600 leading-relaxed mb-6">{service.fullDesc}</p>

          {/* Features */}
          <div className="mb-6">
            <h3 className="font-semibold text-slate-800 mb-3">Services & Treatments</h3>
            <div className="grid grid-cols-2 gap-2">
              {service.features.map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle size={16} className="text-secondary-500 shrink-0" />
                  {feature}
                </div>
              ))}
            </div>
          </div>

          {/* Benefits */}
          <div className="mb-6">
            <h3 className="font-semibold text-slate-800 mb-3">Key Benefits</h3>
            <div className="bg-primary-50 rounded-xl p-4">
              <ul className="space-y-2">
                {service.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-center gap-2 text-sm text-primary-700">
                    <ChevronRight size={16} className="text-primary-500" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to={ROUTES.STAFF_LOGIN} className="flex-1">
              <Button fullWidth size="lg" icon={<Calendar size={18} />}>
                Book Appointment
              </Button>
            </Link>
            <Link to={ROUTES.HOME} className="flex-1">
              <Button variant="outline" fullWidth size="lg" icon={<Phone size={18} />}>
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({
    fullName: '',
    email: '',
    subject: '',
    message: '',
  });
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  const validateContactForm = () => {
    const errors: Record<string, string> = {};
    if (!contactForm.fullName.trim()) errors.fullName = 'Name is required';
    if (!contactForm.email.trim()) errors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email)) errors.email = 'Invalid email format';
    if (!contactForm.subject.trim()) errors.subject = 'Subject is required';
    if (!contactForm.message.trim()) errors.message = 'Message is required';
    return errors;
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateContactForm();
    if (Object.keys(errors).length > 0) {
      setContactErrors(errors);
      return;
    }

    setContactLoading(true);
    try {
      await saveContactMessage(
        contactForm.fullName,
        contactForm.email,
        contactForm.subject,
        contactForm.message
      );
      setContactSuccess(true);
      setContactForm({ fullName: '', email: '', subject: '', message: '' });
      setContactErrors({});
    } catch (err) {
      setContactErrors({ submit: err instanceof Error ? err.message : 'Failed to send message. Please try again.' });
    } finally {
      setContactLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white font-poppins">
      {/* Service Modal */}
      <ServiceModal service={selectedService} onClose={() => setSelectedService(null)} />

      {/* Navbar */}
      <header
        className={[
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
          scrolled ? 'bg-white shadow-md py-3' : 'bg-transparent py-5',
        ].join(' ')}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
              <Stethoscope size={20} className="text-white" />
            </div>
            <div>
              <p className={`font-bold text-lg leading-none ${scrolled ? 'text-slate-800' : 'text-white'}`}>
                Subhan Care
              </p>
              <p className={`text-xs leading-none mt-0.5 ${scrolled ? 'text-slate-500' : 'text-blue-200'}`}>
                Hospital Management System
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            {['home', 'services', 'features', 'about', 'contact'].map(id => (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className={[
                  'text-sm font-medium capitalize transition-colors duration-200',
                  scrolled ? 'text-slate-600 hover:text-primary-600' : 'text-blue-100 hover:text-white',
                ].join(' ')}
              >
                {id}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {/* Patient Portal Button */}
            <Link to="/patient-login">
              <Button
                variant="outline"
                size="sm"
                className={scrolled ? 'border-emerald-500 text-emerald-600 hover:bg-emerald-50' : 'border-white/30 text-white hover:bg-white/10'}
              >
                Patient Portal
              </Button>
            </Link>

            {/* Staff Portal Button */}
            <Link to={ROUTES.STAFF_LOGIN}>
              {scrolled ? (
                <Button variant="primary" size="sm">Staff Portal</Button>
              ) : (
                <Button variant="white" size="sm">Staff Portal</Button>
              )}
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className={`md:hidden p-2 rounded-lg ${scrolled ? 'text-slate-600' : 'text-white'}`}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-white border-t border-slate-100 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-3">
              {['home', 'services', 'features', 'about', 'contact'].map(id => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className="text-left text-sm font-medium capitalize text-slate-700 py-2"
                >
                  {id}
                </button>
              ))}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                <Link to="/patient-login" className="w-full">
                  <Button variant="outline" size="sm" fullWidth className="border-emerald-500 text-emerald-600">
                    Patient Portal
                  </Button>
                </Link>
                <Link to={ROUTES.STAFF_LOGIN} className="w-full">
                  <Button variant="primary" size="sm" fullWidth>Staff Portal</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-900 via-primary-700 to-primary-600" />
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-20 w-64 h-64 bg-secondary-400 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-20 w-full">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 mb-6">
                <Award size={14} className="text-secondary-400" />
                <span className="text-white text-xs font-medium">Pakistan's Leading HMS Platform</span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
                Advanced Care,<br />
                <span className="text-secondary-400">Simplified</span><br />
                Management
              </h1>
              <p className="text-blue-100 text-lg leading-relaxed mb-8 max-w-lg">
                Subhan Care HMS digitizes and centralizes every hospital operation — from patient registration to billing — in one secure, cloud-based platform.
              </p>

              <div className="flex flex-wrap gap-4 mb-10">
                <Link to="/patient-login">
                  <Button variant="white" size="lg" icon={<UserPlus size={18} />}>
                    Patient Portal
                  </Button>
                </Link>
                <Link to={ROUTES.STAFF_LOGIN}>
                  <Button variant="secondary" size="lg" icon={<ChevronRight size={18} />}>
                    Staff Portal
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap gap-6">
                {[
                  { icon: CheckCircle, text: 'HIPAA Compliant' },
                  { icon: CheckCircle, text: 'Cloud Hosted' },
                  { icon: CheckCircle, text: '99.9% Uptime' },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-2">
                    <Icon size={16} className="text-secondary-400" />
                    <span className="text-blue-100 text-sm">{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 gap-5">
              {STATS.map(({ value, label }) => (
                <div key={label} className="bg-white/10 backdrop-blur border border-white/20 rounded-card p-6 text-center">
                  <p className="text-3xl font-bold text-white mb-1">{value}</p>
                  <p className="text-blue-200 text-sm">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-12 lg:hidden">
            {STATS.map(({ value, label }) => (
              <div key={label} className="bg-white/10 border border-white/20 rounded-card p-4 text-center">
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-blue-200 text-xs mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-16 bg-white" style={{ clipPath: 'ellipse(55% 100% at 50% 100%)' }} />
      </section>

      {/* Services Section */}
      <section id="services" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-primary-600 text-sm font-semibold uppercase tracking-wider">Our Specialties</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2 mb-4">Comprehensive Medical Services</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              From primary care to advanced surgical interventions, Subhan Care delivers excellence across every medical discipline.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((service) => (
              <div
                key={service.title}
                onClick={() => setSelectedService(service)}
                className="group p-6 rounded-card border border-slate-100 hover:border-primary-200 hover:shadow-card-hover transition-all duration-300 cursor-pointer"
              >
                <div className={`w-12 h-12 ${service.bg} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <service.icon size={22} className={service.color} />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">{service.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{service.desc}</p>
                <div className="flex items-center gap-1 mt-4 text-primary-600 text-sm font-medium group-hover:gap-2 transition-all">
                  Learn more <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-primary-600 text-sm font-semibold uppercase tracking-wider">System Capabilities</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2 mb-4">Everything You Need in One Platform</h2>
            <p className="text-slate-500 max-w-2xl mx-auto">
              Purpose-built for hospitals — every module designed to eliminate inefficiency and protect patient data.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-card p-6 border border-slate-100 hover:shadow-card-hover transition-shadow duration-300">
                <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center mb-4">
                  <Icon size={20} className="text-primary-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">{title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-primary-600 text-sm font-semibold uppercase tracking-wider">About Subhan Care</span>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2 mb-6">
                A Decade of Innovation in Healthcare Technology
              </h2>
              <p className="text-slate-500 leading-relaxed mb-6">
                Subhan Care Hospital Management System was built with one mission: to eliminate the administrative burden from healthcare professionals so they can focus entirely on patient care.
              </p>
              <p className="text-slate-500 leading-relaxed mb-8">
                Our cloud-based platform unifies every hospital workflow — registration, scheduling, clinical records, prescriptions, billing, and inventory — into a single, secure, role-aware system accessible from anywhere.
              </p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { label: 'Role-Based Access Control', desc: '5 distinct user roles' },
                  { label: 'Cloud Infrastructure', desc: 'AWS/Azure hosted' },
                  { label: 'Data Encryption', desc: 'AES-256 at rest' },
                  { label: 'Audit Logging', desc: 'Complete trail' },
                ].map(({ label, desc }) => (
                  <div key={label} className="flex items-start gap-3">
                    <CheckCircle size={18} className="text-secondary-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-slate-800">{label}</p>
                      <p className="text-xs text-slate-500">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/patient-login">
                  <Button size="md" icon={<UserPlus size={16} />}>Patient Portal</Button>
                </Link>
                <Link to={ROUTES.STAFF_LOGIN}>
                  <Button variant="outline" size="md" icon={<ChevronRight size={16} />}>Staff Portal</Button>
                </Link>
              </div>
            </div>

            <div className="relative">
              <img
                src="https://images.pexels.com/photos/3845810/pexels-photo-3845810.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Hospital Management"
                className="rounded-card shadow-auth w-full object-cover h-[420px]"
              />
              <div className="absolute -bottom-6 -left-6 bg-white rounded-card shadow-card p-4 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-secondary-50 rounded-lg flex items-center justify-center">
                    <Users size={18} className="text-secondary-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">50,000+ Patients</p>
                    <p className="text-xs text-slate-500">Successfully managed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-blue-200 text-sm font-semibold uppercase tracking-wider">Testimonials</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white mt-2 mb-4">Trusted by Healthcare Professionals</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TESTIMONIALS.map(({ name, role, text, rating }) => (
              <div key={name} className="bg-white/10 backdrop-blur border border-white/20 rounded-card p-6">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: rating }).map((_, i) => (
                    <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-blue-100 text-sm leading-relaxed mb-4">"{text}"</p>
                <div>
                  <p className="text-white font-semibold text-sm">{name}</p>
                  <p className="text-blue-200 text-xs">{role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className="text-primary-600 text-sm font-semibold uppercase tracking-wider">Contact Us</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2 mb-4">Get in Touch</h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Ready to transform your hospital operations? Our team is here to help you get started.
            </p>
          </div>
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="flex flex-col gap-6">
              {[
                { icon: MapPin, title: 'Address', lines: ['123 Healthcare Avenue', 'Gulberg III, Lahore, Punjab 54000', 'Pakistan'] },
                { icon: Phone, title: 'Phone', lines: ['+92 42 3456 7890', '+92 300 123 4567'] },
                { icon: Mail, title: 'Email', lines: ['info@subhancare.pk', 'support@subhancare.pk'] },
                { icon: Clock, title: 'Hours', lines: ['Emergency: 24/7', 'OPD: Mon – Sat, 8:00 AM – 8:00 PM'] },
              ].map(({ icon: Icon, title, lines }) => (
                <div key={title} className="flex gap-4">
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center shrink-0">
                    <Icon size={18} className="text-primary-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm mb-1">{title}</p>
                    {lines.map(line => (
                      <p key={line} className="text-slate-500 text-sm">{line}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="bg-slate-50 rounded-card p-6 border border-slate-100 flex flex-col gap-4"
            >
              {contactSuccess ? (
                <div className="text-center py-6">
                  <div className="w-14 h-14 bg-secondary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={28} className="text-secondary-600" />
                  </div>
                  <h3 className="font-semibold text-slate-800 mb-2">Message Sent Successfully!</h3>
                  <p className="text-slate-500 text-sm mb-4">We'll get back to you within 24 hours.</p>
                  <button
                    type="button"
                    onClick={() => setContactSuccess(false)}
                    className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-slate-700">Full Name</label>
                      <input
                        type="text"
                        placeholder="Dr. Ahmed Khan"
                        value={contactForm.fullName}
                        onChange={e => { setContactForm(prev => ({ ...prev, fullName: e.target.value })); setContactErrors(prev => ({ ...prev, fullName: '' })); }}
                        className={`input-height px-3 rounded-card border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all ${contactErrors.fullName ? 'border-danger-400' : 'border-slate-200'}`}
                      />
                      {contactErrors.fullName && <p className="text-xs text-danger-500">{contactErrors.fullName}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-sm font-medium text-slate-700">Email</label>
                      <input
                        type="email"
                        placeholder="ahmed@hospital.pk"
                        value={contactForm.email}
                        onChange={e => { setContactForm(prev => ({ ...prev, email: e.target.value })); setContactErrors(prev => ({ ...prev, email: '' })); }}
                        className={`input-height px-3 rounded-card border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all ${contactErrors.email ? 'border-danger-400' : 'border-slate-200'}`}
                      />
                      {contactErrors.email && <p className="text-xs text-danger-500">{contactErrors.email}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700">Subject</label>
                    <input
                      type="text"
                      placeholder="How can we help?"
                      value={contactForm.subject}
                      onChange={e => { setContactForm(prev => ({ ...prev, subject: e.target.value })); setContactErrors(prev => ({ ...prev, subject: '' })); }}
                      className={`input-height px-3 rounded-card border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all ${contactErrors.subject ? 'border-danger-400' : 'border-slate-200'}`}
                    />
                    {contactErrors.subject && <p className="text-xs text-danger-500">{contactErrors.subject}</p>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700">Message</label>
                    <textarea
                      rows={4}
                      placeholder="Tell us about your hospital's needs..."
                      value={contactForm.message}
                      onChange={e => { setContactForm(prev => ({ ...prev, message: e.target.value })); setContactErrors(prev => ({ ...prev, message: '' })); }}
                      className={`px-3 py-2.5 rounded-card border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500 transition-all resize-none ${contactErrors.message ? 'border-danger-400' : 'border-slate-200'}`}
                    />
                    {contactErrors.message && <p className="text-xs text-danger-500">{contactErrors.message}</p>}
                  </div>
                  {contactErrors.submit && (
                    <p className="text-sm text-danger-500 bg-danger-50 p-3 rounded-card">{contactErrors.submit}</p>
                  )}
                  <Button type="submit" fullWidth loading={contactLoading} icon={contactLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}>
                    {contactLoading ? 'Sending...' : 'Send Message'}
                  </Button>
                </>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
            Ready to Modernize Your Hospital?
          </h2>
          <p className="text-slate-400 mb-8">
            Join hundreds of healthcare facilities already running on Subhan Care HMS.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/patient-login">
              <Button variant="white" size="lg" icon={<UserPlus size={18} />}>
                Patient Portal
              </Button>
            </Link>
            <Link to={ROUTES.STAFF_LOGIN}>
              <Button variant="secondary" size="lg" icon={<ChevronRight size={18} />}>
                Staff Portal
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Stethoscope size={16} className="text-white" />
                </div>
                <span className="text-white font-bold">Subhan Care</span>
              </div>
              <p className="text-sm leading-relaxed">
                Advanced Hospital Management System powering modern healthcare in Pakistan.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Quick Links</h4>
              <div className="flex flex-col gap-2">
                {['Home', 'Services', 'Features', 'About', 'Contact'].map(item => (
                  <button
                    key={item}
                    onClick={() => scrollTo(item.toLowerCase())}
                    className="text-sm text-left hover:text-white transition-colors"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Portals</h4>
              <div className="flex flex-col gap-2">
                <Link to="/patient-login" className="text-sm hover:text-white transition-colors">Patient Portal</Link>
                <Link to={ROUTES.STAFF_LOGIN} className="text-sm hover:text-white transition-colors">Staff Login</Link>
                <Link to={ROUTES.STAFF_SIGNUP} className="text-sm hover:text-white transition-colors">Staff Register</Link>
              </div>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-4">Departments</h4>
              <div className="flex flex-col gap-2">
                {SERVICES.slice(0, 4).map(s => (
                  <button
                    key={s.title}
                    onClick={() => setSelectedService(s)}
                    className="text-sm text-left hover:text-white transition-colors"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm">&copy; {new Date().getFullYear()} Subhan Care HMS. All rights reserved.</p>
            <p className="text-sm">Built with precision for Pakistani Healthcare</p>
          </div>
        </div>
      </footer>
    </div>
  );
}