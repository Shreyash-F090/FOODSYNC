import React from 'react';
import { Outlet } from 'react-router-dom';
import { Leaf, ShieldCheck } from 'lucide-react';
import appConfig from '../config/appConfig';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <div className="hidden lg:flex lg:w-[44%] bg-primary text-white p-10 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Leaf className="h-5 w-5 text-secondary" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-secondary/80 font-medium">
                Research Platform
              </p>
              <h1 className="text-lg font-bold tracking-tight">IFRMS</h1>
            </div>
          </div>

          <div className="mt-14 space-y-5 max-w-md">
            <h2 className="text-3xl font-bold leading-tight">
              Intelligent Food Resource Management System
            </h2>
            <p className="text-sm text-secondary/90 leading-relaxed">
              An integrated research prototype uniting predictive preparation planning, human-verified surplus
              governance, equity-aware redistribution, and reproducible policy simulation.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-4">
              {[
                'Predictive Preparation Engine',
                'Surplus & Demand Intelligence',
                'Human Verification & Allocation',
                'Research Simulation Lab',
              ].map((item) => (
                <div key={item} className="rounded-lg bg-white/10 border border-white/10 p-3 text-xs font-medium text-secondary">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-secondary/80 border-t border-white/15 pt-5">
          <ShieldCheck className="h-4 w-4 text-accent shrink-0" />
          <span>
            Mode: <strong className="text-white uppercase">{appConfig.mode}</strong> — Frontend role guards
            provide UI routing only; production authorization is enforced by the backend REST API.
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
