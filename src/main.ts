import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { isDevMode } from '@angular/core';

registerLocaleData(localePt, 'pt-BR');
bootstrapApplication(AppComponent,{providers:[provideRouter(routes)]}).catch(console.error);

// Initialize Vercel Speed Insights
injectSpeedInsights({
  framework: 'angular',
  debug: isDevMode()
});
