import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

interface DashboardData {
  current_health: any;
  recent_alerts: any[];
  active_incidents: any[];
  recent_actions: any[];
  metrics_summary: any;
  trends: any;
}

@Component({
  selector: 'app-monitoring-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="monitoring-container">
      <header class="monitoring-header">
        <h1>🤖 AI Monitoring Dashboard</h1>
        <button (click)="refresh()" [disabled]="loading()" class="btn btn-primary">
          {{ loading() ? 'Loading...' : 'Refresh' }}
        </button>
      </header>
      
      @if (loading()) {
        <div class="loading">Loading dashboard data...</div>
      } @else if (error()) {
        <div class="error">{{ error() }}</div>
      } @else {
        <div class="dashboard-content">
          <!-- Health Status -->
          @if (dashboardData()?.current_health) {
            <div class="health-card">
              <h2>System Health</h2>
              <div class="status" [class]="'status-' + dashboardData()?.current_health?.overall_status">
                {{ dashboardData()?.current_health?.overall_status | titlecase }}
              </div>
              <div class="metrics">
                <div class="metric">
                  <span class="label">CPU:</span>
                  <span class="value">{{ dashboardData()?.current_health?.cpu_usage }}%</span>
                </div>
                <div class="metric">
                  <span class="label">Memory:</span>
                  <span class="value">{{ dashboardData()?.current_health?.memory_usage }}%</span>
                </div>
                <div class="metric">
                  <span class="label">Response Time:</span>
                  <span class="value">{{ dashboardData()?.current_health?.avg_response_time }}ms</span>
                </div>
              </div>
            </div>
          }
          
          <!-- Alerts -->
          <div class="alerts-card">
            <h2>Recent Alerts</h2>
            @if (dashboardData()?.recent_alerts?.length) {
              <div class="alerts-list">
                @for (alert of dashboardData()?.recent_alerts; track alert.id) {
                  <div class="alert-item" [class]="'alert-' + alert.severity">
                    <strong>{{ alert.title }}</strong>
                    <p>{{ alert.message }}</p>
                    <small>{{ alert.created_at | date }}</small>
                  </div>
                }
              </div>
            } @else {
              <p>No recent alerts</p>
            }
          </div>
          
          <!-- AI Actions -->
          <div class="actions-card">
            <h2>Recent AI Actions</h2>
            @if (dashboardData()?.recent_actions?.length) {
              <div class="actions-list">
                @for (action of dashboardData()?.recent_actions; track action.id) {
                  <div class="action-item">
                    <strong>{{ action.action_type }}</strong>
                    <p>{{ action.description }}</p>
                    <small>{{ action.created_at | date }}</small>
                  </div>
                }
              </div>
            } @else {
              <p>No recent AI actions</p>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .monitoring-container {
      min-height: 100vh;
      background: #f5f5f5;
      padding: 2rem;
    }
    
    .monitoring-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }
    
    .dashboard-content {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 1.5rem;
    }
    
    .health-card,
    .alerts-card,
    .actions-card {
      background: white;
      padding: 1.5rem;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    
    .status {
      font-size: 2rem;
      font-weight: bold;
      margin: 1rem 0;
    }
    
    .status-healthy { color: #10b981; }
    .status-warning { color: #f59e0b; }
    .status-critical { color: #ef4444; }
    
    .metrics {
      display: flex;
      gap: 2rem;
      margin-top: 1rem;
    }
    
    .metric {
      display: flex;
      flex-direction: column;
    }
    
    .alert-item {
      padding: 1rem;
      border-left: 4px solid #ddd;
      margin-bottom: 0.5rem;
    }
    
    .alert-critical { border-left-color: #ef4444; }
    .alert-warning { border-left-color: #f59e0b; }
    
    .btn {
      padding: 0.5rem 1rem;
      border: none;
      border-radius: 5px;
      cursor: pointer;
    }
    
    .btn-primary {
      background: #667eea;
      color: white;
    }
  `]
})
export class MonitoringDashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly dashboardData = signal<DashboardData | null>(null);
  
  ngOnInit(): void {
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/unauthorized']);
      return;
    }
    this.loadDashboard();
  }
  
  loadDashboard(): void {
    this.loading.set(true);
    this.error.set(null);
    
    this.http.get<DashboardData>(`${environment.apiUrl}/monitoring/dashboard/`).subscribe({
      next: (data) => {
        this.dashboardData.set(data);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(error.message || 'Failed to load dashboard');
        this.loading.set(false);
      }
    });
  }
  
  refresh(): void {
    this.loadDashboard();
  }
}

