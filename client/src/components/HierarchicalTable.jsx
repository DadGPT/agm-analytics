import { useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';

const HierarchicalTable = ({ platform, data, color, startDateFilter, endDateFilter }) => {
  const [expandedCampaigns, setExpandedCampaigns] = useState({});
  const [expandedAdGroups, setExpandedAdGroups] = useState({});

  const toggleCampaign = (campaignId) => {
    setExpandedCampaigns(prev => ({
      ...prev,
      [campaignId]: !prev[campaignId]
    }));
  };

  const toggleAdGroup = (adGroupId) => {
    setExpandedAdGroups(prev => ({
      ...prev,
      [adGroupId]: !prev[adGroupId]
    }));
  };

  const formatNumber = (num) => {
    if (num === null || num === undefined) return '-';
    return typeof num === 'number' ? num.toLocaleString(undefined, { maximumFractionDigits: 2 }) : num;
  };

  const formatCurrency = (num) => {
    if (num === null || num === undefined) return '-';
    return typeof num === 'number' ? `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : num;
  };

  const formatPercent = (num) => {
    if (num === null || num === undefined) return '-';
    return typeof num === 'number' ? `${num.toFixed(2)}%` : num;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  // Filter campaigns by date range if filters are set
  const isWithinDateRange = (item) => {
    if (!startDateFilter && !endDateFilter) return true;

    const itemStart = item.startDate ? new Date(item.startDate) : null;
    const itemEnd = item.endDate ? new Date(item.endDate) : null;
    const filterStart = startDateFilter ? new Date(startDateFilter) : null;
    const filterEnd = endDateFilter ? new Date(endDateFilter) : null;

    // Item must overlap with filter range
    // Overlap occurs if: item starts before filter ends AND item ends after filter starts
    if (filterStart && itemEnd && itemEnd < filterStart) return false;
    if (filterEnd && itemStart && itemStart > filterEnd) return false;

    return true;
  };

  // Collect all campaigns from all campaign types and filter by date
  const allCampaigns = [];
  Object.values(data.campaignTypes || {}).forEach(type => {
    Object.values(type.campaigns || {}).forEach(campaign => {
      if (isWithinDateRange(campaign)) {
        allCampaigns.push({ ...campaign, campaignType: type.type });
      }
    });
  });

  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-900',
    red: 'bg-red-50 border-red-200 text-red-900'
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border-2 border-gray-200 overflow-hidden">
      {/* Header */}
      <div className={`${colorClasses[color]} border-b-2 p-6`}>
        <h2 className="text-2xl font-bold flex items-center space-x-3">
          <div className={`w-10 h-10 ${color === 'blue' ? 'bg-gradient-to-br from-blue-600 to-blue-700' : 'bg-gradient-to-br from-red-600 to-red-700'} rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg`}>
            {color === 'blue' ? 'M' : 'G'}
          </div>
          <span>{platform} Analytics</span>
        </h2>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 border-b-2 border-gray-200">
            <tr>
              <th className="text-left p-4 font-bold text-gray-700">Name / Hierarchy</th>
              <th className="text-left p-4 font-bold text-gray-700">Type</th>
              <th className="text-left p-4 font-bold text-gray-700">Start Date</th>
              <th className="text-left p-4 font-bold text-gray-700">End Date</th>
              <th className="text-right p-4 font-bold text-gray-700">Impressions</th>
              <th className="text-right p-4 font-bold text-gray-700">Clicks</th>
              <th className="text-right p-4 font-bold text-gray-700">Spend</th>
              <th className="text-right p-4 font-bold text-gray-700">Conversions</th>
              <th className="text-right p-4 font-bold text-gray-700">CTR</th>
              <th className="text-right p-4 font-bold text-gray-700">CPC</th>
              <th className="text-right p-4 font-bold text-gray-700">Conv. Rate</th>
              <th className="text-center p-4 font-bold text-gray-700">View Ad</th>
            </tr>
          </thead>
          <tbody>
            {allCampaigns.length === 0 ? (
              <tr>
                <td colSpan="12" className="text-center p-8 text-gray-500">
                  No data available. Please upload CSV files and process data.
                </td>
              </tr>
            ) : (
              allCampaigns.map(campaign => {
                const metrics = campaign.metrics || {};
                const isExpanded = expandedCampaigns[campaign.id];

                return (
                  <React.Fragment key={campaign.id}>
                    {/* Campaign Row */}
                    <tr className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer">
                      <td className="p-4" onClick={() => toggleCampaign(campaign.id)}>
                        <div className="flex items-center space-x-2">
                          {Object.keys(campaign.adGroups || {}).length > 0 ? (
                            isExpanded ? <ChevronDown className="w-4 h-4 text-gray-600" /> : <ChevronRight className="w-4 h-4 text-gray-600" />
                          ) : (
                            <span className="w-4"></span>
                          )}
                          <span className="font-bold text-gray-900">{campaign.name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs font-semibold rounded">
                          {campaign.campaignType}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-gray-700">{formatDate(campaign.startDate)}</td>
                      <td className="p-4 text-sm text-gray-700">{formatDate(campaign.endDate)}</td>
                      <td className="p-4 text-right font-semibold">{formatNumber(metrics.impressions)}</td>
                      <td className="p-4 text-right font-semibold">{formatNumber(metrics.clicks)}</td>
                      <td className="p-4 text-right font-semibold">{formatCurrency(metrics.spend || metrics.cost)}</td>
                      <td className="p-4 text-right font-semibold">{formatNumber(metrics.conversions)}</td>
                      <td className="p-4 text-right font-semibold">{formatPercent(metrics.ctr)}</td>
                      <td className="p-4 text-right font-semibold">{formatCurrency(metrics.cpc || metrics.avgCpc)}</td>
                      <td className="p-4 text-right font-semibold">{formatPercent(metrics.conversionRate)}</td>
                      <td className="p-4"></td>
                    </tr>

                    {/* Ad Groups */}
                    {isExpanded && Object.values(campaign.adGroups || {}).map(adGroup => {
                      const agMetrics = adGroup.metrics || {};
                      const agExpanded = expandedAdGroups[adGroup.id];

                      return (
                        <React.Fragment key={adGroup.id}>
                          {/* Ad Group Row */}
                          <tr className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer bg-gray-50">
                            <td className="p-4 pl-12" onClick={() => toggleAdGroup(adGroup.id)}>
                              <div className="flex items-center space-x-2">
                                {Object.keys(adGroup.ads || {}).length > 0 ? (
                                  agExpanded ? <ChevronDown className="w-4 h-4 text-gray-600" /> : <ChevronRight className="w-4 h-4 text-gray-600" />
                                ) : (
                                  <span className="w-4"></span>
                                )}
                                <span className="font-medium text-gray-800">{adGroup.name}</span>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                                Ad Group
                              </span>
                            </td>
                            <td className="p-4 text-sm text-gray-600">{formatDate(adGroup.startDate)}</td>
                            <td className="p-4 text-sm text-gray-600">{formatDate(adGroup.endDate)}</td>
                            <td className="p-4 text-right">{formatNumber(agMetrics.impressions)}</td>
                            <td className="p-4 text-right">{formatNumber(agMetrics.clicks)}</td>
                            <td className="p-4 text-right">{formatCurrency(agMetrics.spend || agMetrics.cost)}</td>
                            <td className="p-4 text-right">{formatNumber(agMetrics.conversions)}</td>
                            <td className="p-4 text-right">{formatPercent(agMetrics.ctr)}</td>
                            <td className="p-4 text-right">{formatCurrency(agMetrics.cpc || agMetrics.avgCpc)}</td>
                            <td className="p-4 text-right">{formatPercent(agMetrics.conversionRate)}</td>
                            <td className="p-4"></td>
                          </tr>

                          {/* Ads */}
                          {agExpanded && Object.values(adGroup.ads || {}).map(ad => {
                            const adMetrics = ad.metrics || {};

                            return (
                              <tr key={ad.id} className="border-b border-gray-100 hover:bg-green-50 bg-gray-50">
                                <td className="p-4 pl-20">
                                  <div className="flex items-center space-x-2">
                                    <span className="w-4"></span>
                                    <span className="text-gray-700">{ad.name}</span>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded">
                                    Ad
                                  </span>
                                </td>
                                <td className="p-4 text-sm text-gray-500">{formatDate(ad.startDate)}</td>
                                <td className="p-4 text-sm text-gray-500">{formatDate(ad.endDate)}</td>
                                <td className="p-4 text-right text-gray-600">{formatNumber(adMetrics.impressions)}</td>
                                <td className="p-4 text-right text-gray-600">{formatNumber(adMetrics.clicks)}</td>
                                <td className="p-4 text-right text-gray-600">{formatCurrency(adMetrics.spend || adMetrics.cost)}</td>
                                <td className="p-4 text-right text-gray-600">{formatNumber(adMetrics.conversions)}</td>
                                <td className="p-4 text-right text-gray-600">{formatPercent(adMetrics.ctr)}</td>
                                <td className="p-4 text-right text-gray-600">{formatCurrency(adMetrics.cpc || adMetrics.avgCpc)}</td>
                                <td className="p-4 text-right text-gray-600">{formatPercent(adMetrics.conversionRate)}</td>
                                <td className="p-4 text-center">
                                  {ad.adLink ? (
                                    <a
                                      href={ad.adLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center space-x-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded transition-all"
                                      title="View ad on platform"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>View</span>
                                    </a>
                                  ) : (
                                    <span className="text-gray-400 text-xs">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Platform Totals Footer */}
      {data.metrics && (
        <div className="bg-gradient-to-r from-gray-100 to-gray-200 border-t-2 border-gray-300 p-6">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Total Impressions</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(data.metrics.impressions)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Total Clicks</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(data.metrics.clicks)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Total Spend</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(data.metrics.spend || data.metrics.cost)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Total Conversions</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(data.metrics.conversions)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Add React import for Fragment
import React from 'react';

export default HierarchicalTable;
