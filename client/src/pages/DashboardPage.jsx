import { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { Upload, BarChart3, FileSpreadsheet, CheckCircle, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { processAllData } from '../utils/dataProcessor.js';
import HierarchicalTable from '../components/HierarchicalTable';

function DashboardPage() {
  // Campaign data state (simplified - only campaign level)
  const [metaCampaign, setMetaCampaign] = useState(() => {
    const saved = localStorage.getItem('metaCampaign');
    return saved ? JSON.parse(saved) : null;
  });

  // COMMENTED OUT - Google data not loading correctly
  // const [googleCampaign, setGoogleCampaign] = useState(() => {
  //   const saved = localStorage.getItem('googleCampaign');
  //   return saved ? JSON.parse(saved) : null;
  // });

  // Processed data and view state
  const [processedData, setProcessedData] = useState(null);
  const [showTables, setShowTables] = useState(false);
  const [uploadSectionCollapsed, setUploadSectionCollapsed] = useState(false);

  // Month filter state - default to September 2025
  const [selectedMonth, setSelectedMonth] = useState(new Date(2025, 8, 1)); // Month 8 = September

  // Define allowed months
  const MIN_MONTH = new Date(2025, 6, 1); // July 2025
  const MAX_MONTH = new Date(2025, 8, 1); // September 2025

  // Calculate start and end dates for the selected month
  const getMonthDates = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0); // Last day of month

    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      monthName: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    };
  };

  const currentMonthDates = getMonthDates(selectedMonth);

  // Check if we can navigate
  const canGoPrevious = selectedMonth > MIN_MONTH;
  const canGoNext = selectedMonth < MAX_MONTH;

  // Navigate to previous month
  const goToPreviousMonth = () => {
    if (canGoPrevious) {
      setSelectedMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    }
  };

  // Navigate to next month
  const goToNextMonth = () => {
    if (canGoNext) {
      setSelectedMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    }
  };

  // Handle CSV file upload
  const handleFileUpload = (file, platform, level) => {
    if (!file) return;

    Papa.parse(file, {
      header: true,
      complete: (results) => {
        const dataObj = {
          fileName: file.name,
          data: results.data,
          uploadedAt: new Date().toISOString()
        };

        // Set state based on platform (only campaign level supported)
        const key = `${platform}${level}`;
        const setters = {
          'metaCampaign': setMetaCampaign,
          // 'googleCampaign': setGoogleCampaign // COMMENTED OUT - Google data not loading correctly
        };

        // Save to state and localStorage
        if (setters[key]) {
          setters[key](dataObj);
          localStorage.setItem(key, JSON.stringify(dataObj));
        } else {
          console.warn(`Upload level "${level}" not supported - only Campaign level is supported`);
        }

        console.log(`${platform} ${level} uploaded:`, file.name, results.data.length, 'rows');
      },
      error: (error) => {
        console.error('Error parsing CSV:', error);
        alert('Error parsing CSV file. Please check the file format.');
      }
    });
  };

  // Handle CSV clear
  const handleClearCSV = (platform, level) => {
    const key = `${platform}${level}`;
    const setters = {
      'metaCampaign': setMetaCampaign,
      // 'googleCampaign': setGoogleCampaign // COMMENTED OUT - Google data not loading correctly
    };

    // Clear from state and localStorage
    if (setters[key]) {
      setters[key](null);
      localStorage.removeItem(key);
      console.log(`${platform} ${level} cleared`);
    }
  };

  // Process all data
  const handleProcessData = () => {
    const uploadedFiles = {
      metaCampaign,
      // googleCampaign // COMMENTED OUT - Google data not loading correctly
    };

    // Check if at least one file is uploaded
    const hasData = Object.values(uploadedFiles).some(file => file !== null);
    if (!hasData) {
      alert('Please upload at least one CSV file before processing.');
      return;
    }

    try {
      const processed = processAllData(uploadedFiles);
      setProcessedData(processed);
      setShowTables(true);
      console.log('Data processed successfully:', processed);
    } catch (error) {
      console.error('Error processing data:', error);
      alert('Error processing data. Please check the console for details.');
    }
  };

  // Go back to upload view
  const handleBackToUpload = () => {
    setShowTables(false);
  };

  // Check if any campaign files are uploaded
  const hasAnyFiles = metaCampaign; // || googleCampaign; // COMMENTED OUT - Google data not loading correctly

  // Auto-process data on initial mount if data exists in localStorage
  useEffect(() => {
    if (metaCampaign && !processedData) {
      console.log('Initial mount - processing existing data from localStorage');
      handleProcessData();
    }
  }, []); // Run once on mount

  // Auto-collapse upload section when files are uploaded
  useEffect(() => {
    if (hasAnyFiles) {
      setUploadSectionCollapsed(true);
    }
  }, [metaCampaign, hasAnyFiles]); // googleCampaign COMMENTED OUT

  // Auto-process data when campaign CSVs are available (when they change)
  useEffect(() => {
    if (metaCampaign && processedData) { // Only reprocess if data already exists (meaning this is a change, not initial load)
      console.log('Data changed - reprocessing');
      handleProcessData();
    }
  }, [metaCampaign]); // googleCampaign COMMENTED OUT

  const UploadBox = ({ platform, level, data, color }) => {
    const colorClasses = {
      blue: {
        gradient: 'from-blue-50 to-blue-100',
        border: 'border-blue-300 hover:border-blue-400',
        badge: 'from-blue-600 to-blue-700',
        button: 'bg-blue-600 hover:bg-blue-700',
        text: 'text-blue-900'
      },
      red: {
        gradient: 'from-red-50 to-red-100',
        border: 'border-red-300 hover:border-red-400',
        badge: 'from-red-600 to-red-700',
        button: 'bg-red-600 hover:bg-red-700',
        text: 'text-red-900'
      }
    };

    const colors = colorClasses[color];

    return (
      <div className={`border-2 border-dashed ${colors.border} rounded-xl p-6 bg-gradient-to-br ${colors.gradient} transition-all`}>
        <div className="flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <h4 className={`text-lg font-bold ${colors.text}`}>{level}</h4>
            {data && (
              <CheckCircle className="w-6 h-6 text-green-600" />
            )}
          </div>

          {data ? (
            <div className="space-y-2">
              <div className="bg-white/80 rounded-lg p-3 border-2 border-green-200">
                <p className="text-sm font-semibold text-gray-900 truncate">{data.fileName}</p>
                <p className="text-xs text-gray-600 mt-1">{data.data.length} rows loaded</p>
                <p className="text-xs text-green-600 font-medium mt-1">✓ Locked in</p>
              </div>
              <button
                onClick={() => handleClearCSV(platform, level)}
                className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold text-sm rounded-lg transition-all"
              >
                Clear & Re-upload
              </button>
            </div>
          ) : (
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    handleFileUpload(file, platform, level);
                    e.target.value = ''; // Reset input
                  }
                }}
              />
              <div className={`flex items-center justify-center space-x-2 px-4 py-2 ${colors.button} text-white font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95`}>
                <Upload className="w-4 h-4" />
                <span className="text-sm">Upload CSV</span>
              </div>
            </label>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-md border-b-2 border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-3xl font-extrabold text-gray-900">Analytics Dashboard</h1>
            </div>
            {showTables && (
              <button
                onClick={handleBackToUpload}
                className="flex items-center space-x-2 px-5 py-2.5 text-gray-700 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all duration-200 font-medium shadow-sm hover:shadow"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Upload</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!showTables ? (
          <>
            {/* CSV Upload Section */}
            <div className="bg-white rounded-2xl shadow-xl border-2 border-gray-200 mb-8">
              {/* Collapsible Header */}
              <div
                className="p-6 cursor-pointer hover:bg-gray-50 transition-all rounded-t-2xl"
                onClick={() => setUploadSectionCollapsed(!uploadSectionCollapsed)}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
                    <FileSpreadsheet className="w-7 h-7 text-indigo-600" />
                    <span>Upload CSV Data</span>
                  </h2>
                  {uploadSectionCollapsed ? (
                    <ChevronDown className="w-6 h-6 text-gray-600" />
                  ) : (
                    <ChevronUp className="w-6 h-6 text-gray-600" />
                  )}
                </div>
                {uploadSectionCollapsed && hasAnyFiles && (
                  <p className="text-sm text-green-600 font-medium mt-2">
                    ✓ Data loaded - Click to expand and manage uploads
                  </p>
                )}
              </div>

              {!uploadSectionCollapsed && (
                <div className="px-8 pb-8">{/* Upload content will go here */}

              {/* Meta Section - Google commented out for debugging */}
              <div className="space-y-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                    M
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Meta Business</h3>
                    <p className="text-sm text-gray-600">Upload your Meta Ads CSV exports</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <UploadBox platform="meta" level="Campaign" data={metaCampaign} color="blue" />
                </div>
              </div>

              {/* COMMENTED OUT - Google Section - Data not loading correctly
              <div className="space-y-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-600 to-red-700 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                    G
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Google Ads</h3>
                    <p className="text-sm text-gray-600">Upload your Google Ads CSV exports</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <UploadBox platform="google" level="Campaign" data={googleCampaign} color="red" />
                </div>
              </div>
              */}

                </div>
              )}
            </div>

            {/* Ready Banner */}
            <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-2xl shadow-2xl p-8 text-white relative overflow-hidden">
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="relative z-10">
                <h2 className="text-4xl font-extrabold mb-3">Ready for Data!</h2>
                <p className="text-xl opacity-95 max-w-3xl">
                  Upload your CSV files at each level (Campaign, Ad Group, Ad) to see your analytics visualized.
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Month Pager */}
            <div className="bg-white rounded-2xl shadow-xl border-2 border-gray-200 p-6 mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Select Month</h2>
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={goToPreviousMonth}
                  disabled={!canGoPrevious}
                  className={`px-6 py-3 font-bold rounded-lg transition-all shadow-md ${
                    canGoPrevious
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-lg transform hover:scale-105 active:scale-95 cursor-pointer'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  ← Previous
                </button>

                <div className="px-8 py-3 bg-gradient-to-r from-indigo-100 to-purple-100 border-2 border-indigo-300 rounded-lg">
                  <p className="text-2xl font-bold text-indigo-900 text-center">
                    {currentMonthDates.monthName}
                  </p>
                  <p className="text-sm text-indigo-700 text-center mt-1">
                    {currentMonthDates.startDate} to {currentMonthDates.endDate}
                  </p>
                </div>

                <button
                  onClick={goToNextMonth}
                  disabled={!canGoNext}
                  className={`px-6 py-3 font-bold rounded-lg transition-all shadow-md ${
                    canGoNext
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-lg transform hover:scale-105 active:scale-95 cursor-pointer'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Next →
                </button>
              </div>
            </div>

            {/* Meta Scorecards */}
            {processedData?.meta && (() => {
              // Filter campaigns by selected month and recalculate metrics BY CAMPAIGN TYPE
              const filterAndRecalculateByType = (data, campaignTypeKey) => {
                const monthStart = new Date(currentMonthDates.startDate);
                const monthEnd = new Date(currentMonthDates.endDate);

                console.log(`=== FILTERING ${campaignTypeKey.toUpperCase()} FOR MONTH ===`);
                console.log('Month range:', currentMonthDates);

                let totalSpend = 0, totalImpressions = 0, totalClicks = 0;
                let includedCount = 0;

                // Check if campaign overlaps with selected month
                const campaignOverlapsMonth = (campaign) => {
                  const campaignStart = campaign.startDate ? new Date(campaign.startDate) : null;
                  const campaignEnd = campaign.endDate ? new Date(campaign.endDate) : null;

                  if (!campaignStart || !campaignEnd) return false;
                  return !(campaignEnd < monthStart || campaignStart > monthEnd);
                };

                // Get campaigns of this type only
                const typeData = data.campaignTypes[campaignTypeKey];
                if (typeData && typeData.campaigns) {
                  Object.values(typeData.campaigns).forEach(campaign => {
                    if (campaignOverlapsMonth(campaign)) {
                      const m = campaign.metrics || {};
                      totalSpend += m.spend || m.cost || 0;
                      totalImpressions += m.impressions || 0;
                      totalClicks += m.clicks || 0;
                      includedCount++;
                      console.log(`  ✅ ${campaign.name}: $${m.spend || 0}`);
                    }
                  });
                }

                console.log(`${campaignTypeKey} - Campaigns included: ${includedCount}`);
                console.log('Totals:', { totalSpend, totalImpressions, totalClicks });

                return {
                  spend: totalSpend,
                  impressions: totalImpressions,
                  clicks: totalClicks,
                  ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
                  count: includedCount
                };
              };

              const boostedMetrics = filterAndRecalculateByType(processedData.meta, 'boostedPosts');
              const darkAdsMetrics = filterAndRecalculateByType(processedData.meta, 'darkAds');

              return (
                <div className="mb-8 space-y-6">
                  {/* Boosted Posts Section */}
                  {boostedMetrics.count > 0 && (
                    <div className="bg-white rounded-2xl shadow-xl border-2 border-blue-200 p-6">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
                          📱
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-gray-900">Boosted Posts</h2>
                          <p className="text-sm text-gray-600">{boostedMetrics.count} campaign{boostedMetrics.count !== 1 ? 's' : ''} this month</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-green-700 uppercase mb-2">Total Spend</p>
                          <p className="text-3xl font-bold text-green-900">
                            ${boostedMetrics.spend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-blue-700 uppercase mb-2">Total Impressions</p>
                          <p className="text-3xl font-bold text-blue-900">
                            {boostedMetrics.impressions.toLocaleString()}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-purple-700 uppercase mb-2">Total Clicks</p>
                          <p className="text-3xl font-bold text-purple-900">
                            {boostedMetrics.clicks.toLocaleString()}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-orange-700 uppercase mb-2">Average CTR</p>
                          <p className="text-3xl font-bold text-orange-900">
                            {boostedMetrics.ctr.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Dark Ads Section */}
                  {darkAdsMetrics.count > 0 && (
                    <div className="bg-white rounded-2xl shadow-xl border-2 border-indigo-200 p-6">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
                          🎯
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-gray-900">Dark Ads</h2>
                          <p className="text-sm text-gray-600">{darkAdsMetrics.count} campaign{darkAdsMetrics.count !== 1 ? 's' : ''} this month</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-green-700 uppercase mb-2">Total Spend</p>
                          <p className="text-3xl font-bold text-green-900">
                            ${darkAdsMetrics.spend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-blue-700 uppercase mb-2">Total Impressions</p>
                          <p className="text-3xl font-bold text-blue-900">
                            {darkAdsMetrics.impressions.toLocaleString()}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-purple-700 uppercase mb-2">Total Clicks</p>
                          <p className="text-3xl font-bold text-purple-900">
                            {darkAdsMetrics.clicks.toLocaleString()}
                          </p>
                        </div>

                        <div className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-300 rounded-xl p-6">
                          <p className="text-sm font-semibold text-orange-700 uppercase mb-2">Average CTR</p>
                          <p className="text-3xl font-bold text-orange-900">
                            {darkAdsMetrics.ctr.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* COMMENTED OUT - Google Table - Data not loading correctly
            {processedData?.google && (
              <div className="space-y-8">
                <HierarchicalTable
                  platform="Google Ads"
                  data={processedData.google}
                  color="red"
                  startDateFilter={currentMonthDates.startDate}
                  endDateFilter={currentMonthDates.endDate}
                />
              </div>
            )}
            */}
          </>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;
