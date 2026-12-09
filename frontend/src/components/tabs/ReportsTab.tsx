'use client';

import React from 'react';
import { getExportXmlUrl } from '../../services/appointment.service';

export const ReportsTab: React.FC = () => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 max-w-2xl shadow-sm">
      <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-3">
        <i className="ph ph-file-xml text-xl"></i>
      </div>
      <h2 className="text-lg font-bold text-slate-800">Exportação em XML Estruturado</h2>
      <p className="text-slate-500 text-xs sm:text-sm mt-1 mb-5 leading-relaxed">
        Faça o download do arquivo XML contendo todos os registros de agendamentos, dados de
        tutores, histórico de pacientes conforme os padrões
        da clínica VetCare.
      </p>
      <button
        onClick={() => window.open(getExportXmlUrl(), '_blank')}
        className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
      >
        <i className="ph ph-download-simple text-lg"></i>
        Baixar Relatório XML Completo
      </button>
    </div>
  );
};
