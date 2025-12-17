import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard-container">
      <header class="dashboard-header">
        <h1>Dashboard</h1>
        <div class="user-info">
          <span>Welcome, {{ currentUser()?.email }}</span>
          <button (click)="logout()" class="btn btn-secondary">Logout</button>
        </div>
      </header>
      
      <div class="dashboard-content">
        <div class="cards">
          <div class="card">
            <h2>Products</h2>
            <p>Manage products</p>
            <a routerLink="/products" class="btn btn-primary">View Products</a>
          </div>
          
          <div class="card">
            <h2>Orders</h2>
            <p>View orders</p>
            <a routerLink="/orders" class="btn btn-primary">View Orders</a>
          </div>
          
          @if (isAdmin()) {
            <div class="card">
              <h2>Monitoring</h2>
              <p>System health monitoring</p>
              <a routerLink="/monitoring" class="btn btn-primary">View Monitoring</a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      min-height: 100vh;
      background: #f5f5f5;
    }
    
    .dashboard-header {
      background: white;
      padding: 1.5rem 2rem;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .user-info {
      display: flex;
      gap: 1rem;
      align-items: center;
    }
    
    .dashboard-content {
      padding: 2rem;
    }
    
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.5rem;
    }
    
    .card {
      background: white;
      padding: 2rem;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    
    .btn {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 5px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      display: inline-block;
    }
    
    .btn-primary {
      background: #667eea;
      color: white;
    }
    
    .btn-secondary {
      background: #f0f0f0;
      color: #333;
    }
  `]
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  
  readonly currentUser = this.authService.currentUser;
  readonly isAdmin = this.authService.isAdmin;
  
  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
    }
  }
  
  logout(): void {
    this.authService.logout();
  }
}

