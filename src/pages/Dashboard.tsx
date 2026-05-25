import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  FileText,
  Clock,
  CheckCircle,
  TrendingUp,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { Escalation, EscalationStats } from '../types';

export default function Dashboard() {
  const { data: escalations, isLoading: escalationsLoading } = useQuery({
    queryKey: ['escalations'],
    queryFn: async () => {
      const res = await fetch('/api/escalations');
      const data = await res.json();
      return data.data as Escalation[];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['escalation-stats'],
    queryFn: async () => {
      const res = await fetch('/api/escalations/stats/summary');
      const data = await res.json();
      return data.data as EscalationStats;
    },
  });

  const priorityEscalations = escalations?.filter(
    (e) => e.priority === 'critical' || e.priority === 'high'
  ) || [];

  const myAssignedEscalations = escalations?.filter(
    (e) => e.assignedTo.includes('mso-001') && !['closed', 'hhe_approved'].includes(e.status)
  ) || [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back! Here's your safety overview.</p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Escalations</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats?.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-zava-red" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-green-600 font-medium">+2</span>
            <span className="text-gray-500 ml-2">from last week</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Pending Review</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats?.byStatus?.hhe_review || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-amber-600 font-medium">{stats?.dueThisWeek || 0}</span>
            <span className="text-gray-500 ml-2">due this week</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Overdue</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats?.overdueCount || 0}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-red-600 font-medium">Requires attention</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Completed This Month</p>
              <p className="text-3xl font-bold text-green-600 mt-2">12</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
            <span className="text-green-600 font-medium">15% increase</span>
          </div>
        </div>
      </div>

      {/* Priority Escalations and My Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Priority Escalations */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Priority Escalations</h2>
            <Link to="/escalations?priority=critical,high" className="text-sm text-zava-red hover:underline flex items-center">
              View all <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {escalationsLoading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : priorityEscalations.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No priority escalations</div>
            ) : (
              priorityEscalations.slice(0, 5).map((escalation) => (
                <Link
                  key={escalation.id}
                  to={`/escalations/${escalation.id}`}
                  className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                          escalation.priority === 'critical'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}>
                          {escalation.priority}
                        </span>
                        <span className="text-xs text-gray-500">{escalation.escalationNumber}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-medium text-gray-900 line-clamp-1">
                        {escalation.title}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {escalation.productInfo.productName}
                      </p>
                    </div>
                    <AlertCircle className={`w-5 h-5 flex-shrink-0 ml-4 ${
                      escalation.priority === 'critical' ? 'text-red-500' : 'text-orange-500'
                    }`} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* My Assigned Escalations */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">My Assignments</h2>
            <Link to="/escalations?assignedTo=mso-001" className="text-sm text-zava-red hover:underline flex items-center">
              View all <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {escalationsLoading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : myAssignedEscalations.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No assigned escalations</div>
            ) : (
              myAssignedEscalations.slice(0, 5).map((escalation) => (
                <Link
                  key={escalation.id}
                  to={`/escalations/${escalation.id}`}
                  className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                          escalation.status === 'assigned'
                            ? 'bg-blue-100 text-blue-800'
                            : escalation.status === 'hhe_draft'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}>
                          {escalation.status.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-gray-500">{escalation.escalationNumber}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-medium text-gray-900 line-clamp-1">
                        {escalation.title}
                      </h3>
                      <div className="mt-1 flex items-center text-xs text-gray-500">
                        <Clock className="w-3 h-3 mr-1" />
                        Due {new Date(escalation.dueDate).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-zava-red to-red-700 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Ready to create an HHE document?</h2>
            <p className="mt-1 text-red-100">
              Our AI-powered system can help you generate comprehensive HHE drafts in minutes.
            </p>
          </div>
          <Link
            to="/escalations"
            className="bg-white text-zava-red px-6 py-3 rounded-lg font-medium hover:bg-red-50 transition-colors flex items-center"
          >
            View Escalations
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>
      </div>
    </div>
  );
}
