import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Truck, Percent, CheckCircle2, ArrowRight, Clock } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api from '../services/api';

export default function SolicitarConvenioPage() {
  const [form, setForm] = useState({
    razonSocial: '',
    ruc: '',
    contactoNombre: '',
    telefono: '',
    email: '',
    ciudadOperacion: 'Juliaca',
    volumenEstimado: '10 a 30 envíos por semana',
    rubro: '',
  });

  const [enviando, setEnviando] = useState(false);
  const [enviada, setEnviada] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.razonSocial.trim() || !form.contactoNombre.trim() || !form.telefono.trim()) {
      setErrorMsg('Completa al menos el nombre del negocio/empresa, persona de contacto y teléfono.');
      return;
    }

    const rucClean = form.ruc.replace(/\D/g, '');
    if (rucClean && rucClean.length !== 11) {
      setErrorMsg('Si ingresas un RUC, debe tener exactamente 11 dígitos numéricos.');
      return;
    }

    setEnviando(true);
    setErrorMsg('');

    try {
      await api.post('/public/solicitud-convenio', {
        ...form,
        ruc: rucClean,
      });
      setEnviada(true);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'No se pudo registrar tu solicitud. Intenta nuevamente.'
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Columna izquierda: Beneficios B2B */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F172A] text-[#F59E0B] text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              <span>Portal Convenios y Emprendedores</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold text-[#0F172A] leading-tight">
              Impulsa tu negocio con envíos y recojos programados
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              Ideal para tiendas online, farmacias, emprendedores y empresas que despachan con
              frecuencia. Revisamos tu solicitud y habilitamos tu acceso corporativo.
            </p>

            <div className="space-y-4 pt-2">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Recojo en tu local o domicilio
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Coordina recojos con motorizados en tu ruta habitual.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-[#0F172A] flex items-center justify-center shrink-0">
                  <Percent className="w-4 h-4 text-[#F59E0B]" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Tarifas preferenciales por volumen
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Mejores condiciones según cantidad de guías y frecuencia semanal.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-slate-700" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    Evaluación y activación
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Nuestro equipo comercial valida tus datos y activa tu cuenta en el sistema.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Columna derecha: Formulario o Estado de Solicitud */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {enviada ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8 text-amber-600" />
                </div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-[#090D16]">
                  Estado: Pendiente de aprobación
                </span>
                <h2 className="font-display text-2xl font-extrabold text-[#0F172A]">
                  Solicitud de convenio registrada
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Hemos recibido los datos de{' '}
                  <strong className="text-[#0F172A]">{form.razonSocial}</strong>. Nuestro equipo
                  evaluará tu solicitud y te notificará cuando tu convenio sea aprobado.
                </p>
                <div className="pt-4 flex flex-wrap justify-center gap-3">
                  <Link
                    to="/"
                    className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
                  >
                    Volver al inicio
                  </Link>
                  <Link
                    to="/mi-envio"
                    className="px-5 py-2.5 rounded-lg bg-[#F59E0B] text-[#090D16] text-sm font-semibold hover:bg-amber-400 transition-colors"
                  >
                    Hacer envío rápido mientras tanto
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F172A]">
                    Solicita tu cuenta Convenio
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Completa los datos de tu emprendimiento o empresa para evaluación comercial.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Razón social / Nombre comercial *
                    </label>
                    <input
                      type="text"
                      name="razonSocial"
                      value={form.razonSocial}
                      onChange={handleChange}
                      placeholder="Ej. Tienda / Empresa S.A.C."
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      RUC (opcional si es emprendimiento)
                    </label>
                    <input
                      type="text"
                      name="ruc"
                      maxLength={11}
                      value={form.ruc}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, ruc: e.target.value.replace(/\D/g, '') }))
                      }
                      placeholder="20XXXXXXXXX o 10XXXXXXXXX"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Persona de contacto *
                    </label>
                    <input
                      type="text"
                      name="contactoNombre"
                      value={form.contactoNombre}
                      onChange={handleChange}
                      placeholder="Nombres y apellidos"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      name="telefono"
                      value={form.telefono}
                      onChange={handleChange}
                      placeholder="9XXXXXXXX"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="contacto@empresa.com"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ciudad principal de recojo
                    </label>
                    <select
                      name="ciudadOperacion"
                      value={form.ciudadOperacion}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] bg-white focus:outline-none focus:border-[#0F172A]"
                    >
                      <option value="Juliaca">Juliaca</option>
                      <option value="Azángaro">Azángaro</option>
                      <option value="Lampa">Lampa</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Volumen estimado de envíos
                    </label>
                    <select
                      name="volumenEstimado"
                      value={form.volumenEstimado}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] bg-white focus:outline-none focus:border-[#0F172A]"
                    >
                      <option value="10 a 30 envíos por semana">10 a 30 envíos por semana</option>
                      <option value="30 a 100 envíos por semana">30 a 100 envíos por semana</option>
                      <option value="Más de 100 envíos por semana">Más de 100 envíos por semana</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Rubro del negocio
                    </label>
                    <input
                      type="text"
                      name="rubro"
                      value={form.rubro}
                      onChange={handleChange}
                      placeholder="Ej. Ropa, farmacia, repuestos, tecnología"
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full py-3 px-5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-60 text-[#090D16] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{enviando ? 'Enviando solicitud...' : 'Enviar solicitud de convenio'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
