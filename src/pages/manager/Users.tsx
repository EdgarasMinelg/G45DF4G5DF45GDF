import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, Plus, Users as UsersIcon, UserPlus } from 'lucide-react';

interface SystemUser {
  id: string;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface Team {
  id: string;
  name: string;
  description: string | null;
  manager_id: string | null;
  is_active: boolean;
  created_at: string;
  manager?: SystemUser;
  member_count?: number;
}

export const Users: React.FC = () => {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'teams'>('users');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersResponse, teamsResponse, membersResponse] = await Promise.all([
        supabase
          .from('system_users')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('teams')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('team_members')
          .select('team_id')
      ]);

      if (usersResponse.error) throw usersResponse.error;
      if (teamsResponse.error) throw teamsResponse.error;

      const usersData = usersResponse.data as SystemUser[];
      const teamsData = teamsResponse.data as Team[];
      const membersData = membersResponse.data || [];

      const memberCounts = membersData.reduce((acc, member) => {
        acc[member.team_id] = (acc[member.team_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const enrichedTeams = teamsData.map(team => ({
        ...team,
        manager: usersData.find(u => u.id === team.manager_id),
        member_count: memberCounts[team.id] || 0
      }));

      setUsers(usersData);
      setTeams(enrichedTeams);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (team.description && team.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'manager':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'operative':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      default:
        return 'bg-white/10 text-white/60 border-white/20';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-white/20 border-t-white" />
          <p className="mt-4 text-sm text-white/60">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Users & Teams</h1>
            <p className="mt-2 text-white/60">Manage users and team assignments</p>
          </div>
          <button className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 py-3 font-medium transition hover:bg-white/15">
            <Plus className="h-5 w-5" />
            {activeTab === 'users' ? 'New User' : 'New Team'}
          </button>
        </div>

        <div className="flex gap-4 border-b border-white/12">
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-4 px-4 font-medium transition border-b-2 ${
              activeTab === 'users'
                ? 'border-white text-white'
                : 'border-transparent text-white/60 hover:text-white/80'
            }`}
          >
            <div className="flex items-center gap-2">
              <UsersIcon className="h-4 w-4" />
              Users
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">
                {users.length}
              </span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('teams')}
            className={`pb-4 px-4 font-medium transition border-b-2 ${
              activeTab === 'teams'
                ? 'border-white text-white'
                : 'border-transparent text-white/60 hover:text-white/80'
            }`}
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Teams
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">
                {teams.length}
              </span>
            </div>
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-white/12 bg-white/5 py-3 pl-12 pr-4 text-white placeholder-white/40 focus:border-white/30 focus:outline-none focus:ring-1 focus:ring-white/30"
          />
        </div>

        {activeTab === 'users' && (
          <div className="space-y-4">
            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-white/12 bg-white/5 p-12 text-center backdrop-blur-xl">
                <p className="text-white/60">No users found</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="group rounded-2xl border border-white/12 bg-white/5 p-6 backdrop-blur-xl transition hover:border-white/20"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                            <UsersIcon className="h-6 w-6 text-white/60" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold">{user.display_name}</h3>
                            <p className="text-sm text-white/60">{user.email}</p>
                          </div>
                          <span
                            className={`rounded-full border px-3 py-1 text-xs uppercase tracking-wider ${getRoleBadgeColor(
                              user.role
                            )}`}
                          >
                            {user.role}
                          </span>
                          {!user.is_active && (
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-wider text-white/60">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-white/60">
                          <span>Joined {new Date(user.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'teams' && (
          <div className="space-y-4">
            {filteredTeams.length === 0 ? (
              <div className="rounded-2xl border border-white/12 bg-white/5 p-12 text-center backdrop-blur-xl">
                <p className="text-white/60">No teams found</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {filteredTeams.map((team) => (
                  <div
                    key={team.id}
                    className="group rounded-2xl border border-white/12 bg-white/5 p-6 backdrop-blur-xl transition hover:border-white/20"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                            <UserPlus className="h-6 w-6 text-white/60" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold">{team.name}</h3>
                            {team.description && (
                              <p className="text-sm text-white/60">{team.description}</p>
                            )}
                          </div>
                          {!team.is_active && (
                            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-wider text-white/60">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-6 text-sm text-white/60">
                          <span>
                            Manager: {team.manager?.display_name || 'Unassigned'}
                          </span>
                          <span>{team.member_count} member{team.member_count !== 1 ? 's' : ''}</span>
                          <span>Created {new Date(team.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
