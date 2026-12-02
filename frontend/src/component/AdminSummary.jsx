import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import SummaryCard from './SummaryCard';
import { 
  Users, 
  Building2, 
  ClipboardList, 
  CheckCircle2, 
  XCircle, 
  UserPlus, 
  CheckCircle, 
  DollarSign, 
  BookOpen, 
  Archive 
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { displayClearanceStatus } from '../utils/clearanceStatus.js';

const AdminSummary = () => {
  const navigate = useNavigate();
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [stats, setStats] = useState({
    employees: 0,
    departments: 0,
    pendingClearance: 0,
    approvedClearance: 0,
    rejectedClearance: 0,
    completedClearance: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [empRes, deptRes, clearRes] = await Promise.all([
          API.get('/employee'),
          API.get('/department'),
          API.get('/clearance')
        ]);

        const employees = empRes.data?.employees?.length || 0;
        const departments = deptRes.data?.departments?.length || 0;
        const clearances = clearRes.data?.clearances || [];

        const pending = clearances.filter(c => c.status === 'Pending' || c.status === 'Pending Dept Head Approval').length;
        const approved = clearances.filter(c => c.status === 'Approved').length;
        const rejected = clearances.filter(c => displayClearanceStatus(c.status || c.overallStatus) === 'Returned').length;
        const completed = clearances.filter(c => c.status === 'Completed' || c.status === 'Cleared').length;

        setStats({
          employees,
          departments,
          pendingClearance: pending,
          approvedClearance: approved,
          rejectedClearance: rejected,
          completedClearance: completed
        });
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
        // Keep default values on error
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);
  // Chart Data Using Real Stats
  const chartData = [
    { name: 'Pending', value: stats.pendingClearance, color: '#f97316' },   // Orange
    { name: 'Approved', value: stats.approvedClearance, color: '#16a34a' },  // Green
    { name: 'Returned', value: stats.rejectedClearance, color: '#2563eb' },   // Blue
    { name: 'Completed', value: stats.completedClearance, color: '#dc2626' }  // Red
  ];

  // Recent Activities (Anonymous/Without full names)
  const recentActivities = [
    {
      id: 1,
      icon: <UserPlus className="w-4 h-4 text-blue-600" />,
      bg: 'bg-blue-50',
      text: 'New clearance request created',
      time: '10 min ago'
    },
    {
      id: 2,
      icon: <CheckCircle className="w-4 h-4 text-emerald-600" />,
      bg: 'bg-emerald-50',
      text: 'IT approval completed',
      time: '1 hour ago'
    },
    {
      id: 3,
      icon: <DollarSign className="w-4 h-4 text-purple-600" />,
      bg: 'bg-purple-50',
      text: 'Finance approval completed',
      time: '2 hours ago'
    },
    {
      id: 4,
      icon: <BookOpen className="w-4 h-4 text-amber-600" />,
      bg: 'bg-amber-50',
      text: 'Library approval completed',
      time: '3 hours ago'
    },
    {
      id: 5,
      icon: <Archive className="w-4 h-4 text-rose-600" />,
      bg: 'bg-rose-50',
      text: 'Store approval completed',
      time: '4 hours ago'
    },
    {
      id: 6,
      icon: <Users className="w-4 h-4 text-blue-600" />,
      bg: 'bg-blue-50',
      text: 'New employee added to system',
      time: '5 hours ago'
    }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Admin Dashboard Overview</h2>

      {/* 1. Top 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <SummaryCard
          icon={<Users className="w-6 h-6" />}
          text="Employees"
          number={stats.employees}
          iconBg="bg-blue-50"
          textColor="text-blue-600"
        />
        <SummaryCard
          icon={<Building2 className="w-6 h-6" />}
          text="Departments"
          number={stats.departments}
          iconBg="bg-purple-50"
          textColor="text-purple-600"
        />
        <SummaryCard
          icon={<ClipboardList className="w-6 h-6" />}
          text="Pending Clearance"
          number={stats.pendingClearance}
          iconBg="bg-amber-50"
          textColor="text-amber-600"
        />
        <SummaryCard
          icon={<CheckCircle2 className="w-6 h-6" />}
          text="Approved"
          number={stats.approvedClearance}
          iconBg="bg-emerald-50"
          textColor="text-emerald-600"
        />
        <SummaryCard
          icon={<XCircle className="w-6 h-6" />}
          text="Returned"
          number={stats.rejectedClearance}
          iconBg="bg-rose-50"
          textColor="text-rose-600"
        />
      </div>

      {/* 2. Middle Content Grid (Recent Activities & Clearance Status Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recent Activities Section */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Activities</h3>
            <div className="divide-y divide-slate-100">
              {recentActivities.slice(0, showAllActivities ? recentActivities.length : 6).map((activity) => (
                <div key={activity.id} className="py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${activity.bg}`}>
                      {activity.icon}
                    </div>
                    <span className="text-slate-700 font-medium">{activity.text}</span>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap ml-2">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
          <button onClick={() => setShowAllActivities(!showAllActivities)} className="mt-6 text-center text-sm font-semibold text-blue-600 hover:text-blue-700 w-full pt-2 border-t border-slate-100">
            {showAllActivities ? 'Show Less Activities' : 'View All Activities'}
          </button>
        </div>

        {/* Clearance Status Donut Chart Section */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Clearance Status</h3>
            <p className="text-sm font-semibold text-blue-600 mt-1">Total: {stats.pendingClearance + stats.approvedClearance + stats.rejectedClearance + stats.completedClearance}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center mt-4">
              {/* Donut Chart */}
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend */}
              <div className="space-y-3 pl-2">
                {chartData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></span>
                      <span className="text-slate-600 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button onClick={() => navigate('/admin-dashboard/reports')} className="mt-6 text-center text-sm font-semibold text-blue-600 hover:text-blue-700 w-full pt-2 border-t border-slate-100">
            View Full Report
          </button>
        </div>

      </div>

      {/* 3. Footer Section */}
      <footer className="flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400 pt-6 border-t border-slate-200">
        <p>© 2024 Bahir Dar University. All Rights Reserved.</p>
        <p>Employee Clearance Management System v1.0</p>
      </footer>
    </div>
  );
};

export default AdminSummary;