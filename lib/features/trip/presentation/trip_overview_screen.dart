import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../database/app_database.dart';
import '../../../shared/services/app_settings_service.dart';
import '../../../shared/theme/app_colors.dart';
import '../../courses/repository/course_repository.dart';
import '../../courses/repository/trip_schedule_repository.dart';
import '../../players/repository/player_repository.dart';
import '../../publish/services/website_publish_service.dart';
import '../../rounds/import/presentation/gemini_key_config_dialog.dart';
import '../../rounds/models/active_round_session.dart';
import '../../rounds/models/birdie_pot_models.dart';
import '../../rounds/presentation/active_scoring_screen.dart';
import '../../rounds/presentation/new_round_setup_screen.dart';
import '../../rounds/presentation/round_summary_screen.dart';
import '../../rounds/repository/round_repository.dart';
import '../../tournaments/presentation/tournament_setup_screen.dart';
import '../../tournaments/repository/tournament_repository.dart';
import '../../publish/presentation/github_token_config_dialog.dart';
import 'edit_website_links_dialog.dart';

class TripOverviewScreen extends StatelessWidget {
  final TournamentRepository tournamentRepository;
  final CourseRepository courseRepository;
  final PlayerRepository playerRepository;
  final RoundRepository roundRepository;

  const TripOverviewScreen({
    super.key,
    required this.tournamentRepository,
    required this.courseRepository,
    required this.playerRepository,
    required this.roundRepository,
  });

  @override
  Widget build(BuildContext context) {
    final dateFormat = DateFormat('MMM d, yyyy');

    return Scaffold(
      appBar: AppBar(
        title: const Text('Arcadia Trip'),
        actions: [
          IconButton(
            icon: const Icon(Icons.cloud_upload_outlined, color: AppColors.lakeCyan, size: 28),
            tooltip: 'Push Standings to Website',
            onPressed: () => _publishToWebsite(context),
          ),
          StreamBuilder<Tournament?>(
            stream: tournamentRepository.watchActiveTournament(),
            builder: (context, snap) {
              final tournament = snap.data;
              return IconButton(
                icon: const Icon(Icons.settings_outlined, color: AppColors.cyanLight, size: 28),
                tooltip: 'Settings & Options',
                onPressed: () => _showSettingsModal(context, tournament),
              );
            },
          ),
        ],
      ),
      body: StreamBuilder<Tournament?>(
        stream: tournamentRepository.watchActiveTournament(),
        builder: (context, snapTournament) {
          final tournament = snapTournament.data;

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Hero Photographic Trip Banner with Tournament Crest
              Container(
                height: 310,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppColors.lakeCyan.withValues(alpha: 0.6), width: 1.5),
                  boxShadow: [
                    BoxShadow(
                      color: AppColors.lakeCyan.withValues(alpha: 0.2),
                      blurRadius: 18,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(19),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      // High-res Coastal Course Photography
                      Image.asset(
                        'assets/images/arcadia_bluffs.jpg',
                        fit: BoxFit.cover,
                      ),

                      // Rich Gradient Overlay for Crisp Text Readability
                      Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              Colors.black.withValues(alpha: 0.25),
                              const Color(0xFF07111C).withValues(alpha: 0.85),
                              const Color(0xFF050D16).withValues(alpha: 0.98),
                            ],
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            stops: const [0.0, 0.55, 1.0],
                          ),
                        ),
                      ),

                      // Content Layer
                      Padding(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF0C1D2F).withValues(alpha: 0.85),
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(color: AppColors.lakeCyan.withValues(alpha: 0.8), width: 1.5),
                                  ),
                                  child: const Row(
                                    children: [
                                      Icon(Icons.location_on, color: AppColors.lakeCyan, size: 16),
                                      SizedBox(width: 4),
                                      Text(
                                        'ARCADIA BLUFFS 2027',
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w900,
                                          letterSpacing: 1.2,
                                          color: AppColors.cyanLight,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),

                                // Large Prominent Tournament Crest Emblem with Hero Morph
                                Hero(
                                  tag: 'arcadia_cup_crest_hero',
                                  child: Material(
                                    type: MaterialType.transparency,
                                    child: Container(
                                      width: 96,
                                      height: 96,
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        border: Border.all(color: AppColors.duneSand, width: 3.2),
                                        boxShadow: [
                                          BoxShadow(
                                            color: AppColors.duneSand.withValues(alpha: 0.5),
                                            blurRadius: 18,
                                            spreadRadius: 2,
                                          ),
                                          BoxShadow(
                                            color: Colors.black.withValues(alpha: 0.8),
                                            blurRadius: 10,
                                            offset: const Offset(0, 4),
                                          ),
                                        ],
                                      ),
                                      child: ClipOval(
                                        child: Image.asset(
                                          'assets/images/arcadia_cup_crest.jpg',
                                          fit: BoxFit.cover,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const Spacer(),

                            Text(
                              tournament?.name ?? 'Arcadia Coastal Cup',
                              style: const TextStyle(
                                fontSize: 30,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.4,
                                color: Colors.white,
                                shadows: [
                                  Shadow(color: Colors.black, blurRadius: 10, offset: Offset(0, 2)),
                                ],
                              ),
                            ),
                            const SizedBox(height: 6),
                            Row(
                              children: [
                                const Icon(Icons.calendar_month, color: AppColors.duneSand, size: 18),
                                const SizedBox(width: 6),
                                Text(
                                  tournament != null
                                      ? '${dateFormat.format(DateTime.fromMillisecondsSinceEpoch(tournament.startDate))} - ${dateFormat.format(DateTime.fromMillisecondsSinceEpoch(tournament.endDate))}'
                                      : 'Set up your trip dates & competition format',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                              const SizedBox(height: 12),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                                decoration: BoxDecoration(
                                  color: AppColors.lakeDeep.withValues(alpha: 0.5),
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: AppColors.lakeCyan, width: 1.3),
                                ),
                                child: const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.groups, color: AppColors.cyanLight, size: 16),
                                    SizedBox(width: 6),
                                    Text(
                                      '2-MAN ROTATING TEAMS • NET STABLEFORD',
                                      style: TextStyle(
                                        color: Colors.white,
                                        fontSize: 13,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: 0.6,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 14),

              // Coastal Live Conditions Bar
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                decoration: BoxDecoration(
                  color: AppColors.surfaceElevated,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppColors.cardBorder),
                ),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.air, color: AppColors.lakeCyan, size: 20),
                        SizedBox(width: 8),
                        Text(
                          'Bluffs Wind: 14 mph NW',
                          style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        Icon(Icons.wb_sunny_outlined, color: AppColors.duneSand, size: 18),
                        SizedBox(width: 6),
                        Text(
                          '71°F • Lake Michigan',
                          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.duneLight),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Birdie Pot Pool Live Banner
              StreamBuilder<List<SavedRound>>(
                stream: roundRepository.watchSavedRounds(),
                builder: (context, snap) {
                  final rounds = snap.data ?? [];
                  final sessions = <ActiveRoundSession>[];
                  for (final r in rounds) {
                    try {
                      final map = jsonDecode(r.roundPayloadJson) as Map<String, dynamic>;
                      sessions.add(ActiveRoundSession.fromJson(map));
                    } catch (_) {}
                  }
                  final ledger = TripBirdiePotLedger.calculate(sessions);

                  return Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF261D05), Color(0xFF100C02)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0xFFE5C07B).withValues(alpha: 0.7), width: 1.4),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: const Color(0xFFE5C07B).withValues(alpha: 0.2),
                            shape: BoxShape.circle,
                            border: Border.all(color: const Color(0xFFE5C07B)),
                          ),
                          child: const Icon(Icons.monetization_on, color: Color(0xFFE5C07B), size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  const Text(
                                    'BIRDIE POT POOL',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w900,
                                      color: Color(0xFFE5C07B),
                                      letterSpacing: 1.1,
                                    ),
                                  ),
                                  Text(
                                    '\$${ledger.totalCumulativePot.toStringAsFixed(0)} CUMULATIVE',
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w900,
                                      color: Color(0xFFF7D98C),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(
                                ledger.tripWinnerNames.isNotEmpty
                                    ? 'Reigning Leader: ${ledger.tripWinnerNames.join(' & ')} (H${ledger.tripWinningHole}, R${ledger.tripWinningRoundNumber})'
                                    : '\$2/birdie per player • \$1 Round Pot, \$1 Cumulative • Last birdie wins!',
                                style: const TextStyle(fontSize: 13, color: Colors.white70),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
              const SizedBox(height: 14),

              // Public Website Summary & Live Standings Card (Editable)
              const _WebsiteSummaryCard(),
              const SizedBox(height: 18),

              // Active Round Draft Banner (if playing) with Large Fonts
              StreamBuilder<ActiveRoundSession?>(
                stream: roundRepository.watchActiveDraft(),
                builder: (context, draftSnap) {
                  final draft = draftSnap.data;
                  if (draft == null) return const SizedBox.shrink();

                  return Container(
                    margin: const EdgeInsets.only(bottom: 18),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppColors.lakeDeep.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.lakeCyan, width: 1.5),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.lakeCyan,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(Icons.play_circle_fill, color: Color(0xFF06111D), size: 30),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'ROUND IN PROGRESS',
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w900,
                                  letterSpacing: 1.2,
                                  color: AppColors.cyanLight,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${draft.courseName} • Hole ${draft.currentHoleNumber}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 19,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () => _showActiveRoundOptions(context, draft),
                          icon: const Icon(Icons.more_horiz, size: 22),
                          label: const Text('Options', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppColors.lakeCyan,
                            foregroundColor: const Color(0xFF06111D),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),

              // Quick Action: Start New Round Button (Big Touch Target)
              ElevatedButton.icon(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => NewRoundSetupScreen(
                        courseRepository: courseRepository,
                        playerRepository: playerRepository,
                        tournamentRepository: tournamentRepository,
                        roundRepository: roundRepository,
                        tournamentId: tournament?.id,
                      ),
                    ),
                  );
                },
                icon: const Icon(Icons.add_circle, size: 28),
                label: const Text('Start New Round', style: TextStyle(fontSize: 21, fontWeight: FontWeight.w900)),
                style: ElevatedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                ),
              ),
              const SizedBox(height: 24),

              // Completed Rounds Section with Large Text
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'COMPLETED ROUNDS',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1.1,
                      color: AppColors.cyanLight,
                    ),
                  ),
                  StreamBuilder<List<SavedRound>>(
                    stream: roundRepository.watchSavedRounds(),
                    builder: (context, snap) {
                      final count = snap.data?.length ?? 0;
                      return Text(
                        '$count Round${count == 1 ? '' : 's'}',
                        style: const TextStyle(color: Colors.white70, fontSize: 16, fontWeight: FontWeight.w700),
                      );
                    },
                  ),
                ],
              ),
              const SizedBox(height: 10),

              StreamBuilder<List<SavedRound>>(
                stream: roundRepository.watchSavedRounds(),
                builder: (context, snapRounds) {
                  final rounds = snapRounds.data ?? [];
                  if (rounds.isEmpty) {
                    return Container(
                      padding: const EdgeInsets.all(28),
                      decoration: BoxDecoration(
                        color: AppColors.cardDark,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppColors.cardBorder),
                      ),
                      child: const Column(
                        children: [
                          Icon(Icons.sports_golf, size: 48, color: Colors.white30),
                          SizedBox(height: 14),
                          Text(
                            'No rounds completed yet',
                            style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.bold),
                          ),
                          SizedBox(height: 6),
                          Text(
                            'Tap "Start New Round" above when you get to the 1st tee.',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: Colors.white60, fontSize: 16),
                          ),
                        ],
                      ),
                    );
                  }

                  return Column(
                    children: rounds.map((r) {
                      final playedDate =
                          DateTime.fromMillisecondsSinceEpoch(r.datePlayed);
                      final lowerCourse = r.courseName.toLowerCase();
                      final isShort = lowerCourse.contains('bootlegger') ||
                          lowerCourse.contains('dozen') ||
                          lowerCourse.contains('threetops') ||
                          lowerCourse.contains('short') ||
                          lowerCourse.contains('par 3');

                      return Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(
                            color: isShort ? AppColors.shortCoursePurple : AppColors.cardBorder,
                            width: isShort ? 1.8 : 1.0,
                          ),
                        ),
                        child: ListTile(
                          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          leading: Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: isShort ? AppColors.shortCoursePurpleBadge : AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: isShort ? AppColors.shortCoursePurple : AppColors.cardBorder),
                            ),
                            child: Icon(Icons.sports_golf,
                                color: isShort ? AppColors.shortCoursePurpleLight : AppColors.lakeCyan, size: 28),
                          ),
                          title: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  'Round ${r.roundNumber}: ${r.courseName}',
                                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 19),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              if (isShort) ...[
                                const SizedBox(width: 6),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: AppColors.shortCoursePurpleBadge,
                                    borderRadius: BorderRadius.circular(4),
                                    border: Border.all(color: AppColors.shortCoursePurple),
                                  ),
                                  child: const Text('SHORT COURSE', style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Color(0xFFF3E8FF))),
                                ),
                              ],
                            ],
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 4.0),
                            child: Text(
                              isShort
                                  ? '${dateFormat.format(playedDate)} • Casual Play / Birdie Pot'
                                  : '${dateFormat.format(playedDate)} • Winner: ${r.winnerName ?? 'Completed'}',
                              style: TextStyle(
                                fontSize: 16,
                                color: isShort ? AppColors.shortCoursePurpleGlow : Colors.white70,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          trailing: PopupMenuButton<String>(
                            icon: const Icon(Icons.more_vert, color: Colors.white70, size: 26),
                            color: const Color(0xFF0F1E2E),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                              side: const BorderSide(color: AppColors.cardBorder),
                            ),
                            onSelected: (val) async {
                              if (val == 'view') {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => RoundSummaryScreen(
                                      roundRepository: roundRepository,
                                      roundId: r.id,
                                    ),
                                  ),
                                );
                              } else if (val == 'unlock') {
                                await _performUnlock(context, r);
                              } else if (val == 'delete') {
                                final confirmed = await showDialog<bool>(
                                  context: context,
                                  builder: (ctx) => AlertDialog(
                                    title: Text('Delete Round ${r.roundNumber}?', style: const TextStyle(fontWeight: FontWeight.bold)),
                                    content: Text(
                                      'Are you sure you want to delete Round ${r.roundNumber} (${r.courseName})? This will remove all saved scores and cannot be undone.',
                                      style: const TextStyle(fontSize: 16),
                                    ),
                                    actions: [
                                      TextButton(
                                        onPressed: () => Navigator.of(ctx).pop(false),
                                        child: const Text('Cancel'),
                                      ),
                                      ElevatedButton(
                                        style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
                                        onPressed: () => Navigator.of(ctx).pop(true),
                                        child: const Text('Delete Round', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                                      ),
                                    ],
                                  ),
                                );
                                if (confirmed == true) {
                                  await roundRepository.deleteSavedRound(r.id);
                                  if (context.mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text('Round ${r.roundNumber} deleted'),
                                        backgroundColor: Colors.redAccent,
                                      ),
                                    );
                                  }
                                }
                              }
                            },
                            itemBuilder: (ctx) => [
                              const PopupMenuItem(
                                value: 'view',
                                child: Row(
                                  children: [
                                    Icon(Icons.visibility_outlined, color: AppColors.lakeCyan, size: 20),
                                    SizedBox(width: 10),
                                    Text('View Scorecard', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                                  ],
                                ),
                              ),
                              const PopupMenuItem(
                                value: 'unlock',
                                child: Row(
                                  children: [
                                    Icon(Icons.lock_open, color: AppColors.duneSand, size: 20),
                                    SizedBox(width: 10),
                                    Text('Unlock & Edit Round', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w600)),
                                  ],
                                ),
                              ),
                              const PopupMenuItem(
                                value: 'delete',
                                child: Row(
                                  children: [
                                    Icon(Icons.delete_outline, color: Colors.redAccent, size: 20),
                                    SizedBox(width: 10),
                                    Text('Delete Round', style: TextStyle(color: Colors.redAccent, fontWeight: FontWeight.w600)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => RoundSummaryScreen(
                                  roundRepository: roundRepository,
                                  roundId: r.id,
                                ),
                              ),
                            );
                          },
                        ),
                      );
                    }).toList(),
                  );
                },
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _publishToWebsite(BuildContext context) async {
    final token = await AppSettingsService.getGitHubToken();
    if (token == null || token.isEmpty) {
      if (!context.mounted) return;
      final configured = await GitHubTokenConfigDialog.show(context);
      if (configured != true) return;
    }

    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Row(
          children: [
            SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.lakeCyan),
            ),
            SizedBox(width: 14),
            Text('Publishing live tournament standings to website...'),
          ],
        ),
        duration: Duration(seconds: 2),
      ),
    );

    final result = await WebsitePublishService.publishTournament(
      tournamentRepo: tournamentRepository,
      courseRepo: courseRepository,
      playerRepo: playerRepository,
      roundRepo: roundRepository,
    );

    if (context.mounted) {
      ScaffoldMessenger.of(context).hideCurrentSnackBar();
      if (result.message == 'NEEDS_GITHUB_TOKEN') {
        final configured = await GitHubTokenConfigDialog.show(context);
        if (configured == true && context.mounted) {
          await _publishToWebsite(context);
        }
        return;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            result.success
                ? '✅ Standings pushed to website successfully (${DateFormat('h:mm a').format(DateTime.now())})'
                : '⚠️ ${result.message}',
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
          backgroundColor: result.success ? const Color(0xFF0F382A) : const Color(0xFF381515),
          duration: const Duration(seconds: 4),
        ),
      );
    }
  }

  void _showSettingsModal(BuildContext context, Tournament? tournament) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF0C1927),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (bottomSheetCtx) {
        return SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.settings, color: AppColors.lakeCyan, size: 26),
                        SizedBox(width: 10),
                        Text(
                          'Trip & App Settings',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white70),
                      onPressed: () => Navigator.of(bottomSheetCtx).pop(),
                    ),
                  ],
                ),
                const Divider(color: AppColors.cardBorder, height: 24),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.lakeCyan.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.tune, color: AppColors.lakeCyan, size: 26),
                  ),
                  title: const Text(
                    'Trip & Tournament Setup',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Dates, rules, 8-player roster & team pairings',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => TournamentSetupScreen(
                          tournamentRepository: tournamentRepository,
                          playerRepository: playerRepository,
                          tournament: tournament,
                        ),
                      ),
                    );
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.duneSand.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.lock_open, color: AppColors.duneSand, size: 26),
                  ),
                  title: const Text(
                    'Unlock a Round',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Reopen a finalized round to edit scores, tees, or handicaps',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    _showUnlockRoundDialog(context);
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFF10B981).withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.lock_reset, color: Color(0xFF34D399), size: 26),
                  ),
                  title: const Text(
                    'Undo / Unlock Finalized Pairings',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Reopen schedule pairings to generate new matchups or edit rounds',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () async {
                    Navigator.of(bottomSheetCtx).pop();
                    await _showUnlockScheduleDialog(context);
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.amber.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.auto_awesome, color: Colors.amberAccent, size: 26),
                  ),
                  title: const Text(
                    'Configure Gemini AI API Key',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'OCR scorecard scanner primary & backup keys',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    GeminiKeyConfigDialog.show(context);
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.lakeCyan.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.key, color: AppColors.lakeCyan, size: 26),
                  ),
                  title: const Text(
                    'GitHub Publishing Token',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Configure token to push live standings to ckmendo.github.io/Arcadia',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    GitHubTokenConfigDialog.show(context);
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.green.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.public, color: Colors.greenAccent, size: 26),
                  ),
                  title: const Text(
                    'Website & Public Live Links',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Manage live leaderboard address & TinyURL',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    EditWebsiteLinksDialog.show(context);
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _showUnlockScheduleDialog(BuildContext context) async {
    final tripRepo = TripScheduleRepository();
    final isFinalized = await tripRepo.isScheduleFinalized();
    if (!isFinalized) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Trip schedule pairings are not currently finalized.'),
          ),
        );
      }
      return;
    }

    if (!context.mounted) return;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Undo Finalized Pairings?', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        content: const Text(
          'Unlocking will reopen the tournament schedule so you can choose new pairings or edit rounds and tee times.',
          style: TextStyle(fontSize: 16, height: 1.35),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel', style: TextStyle(fontSize: 16)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFD97706)),
            child: const Text('Unlock Pairings', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm == true) {
      await tripRepo.unlockSchedule();
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: Color(0xFF78350F),
            content: Text('🔓 Pairings unlocked. You can now re-generate or adjust pairings in Courses & Schedule.', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ),
        );
      }
    }
  }

  void _showActiveRoundOptions(BuildContext context, ActiveRoundSession draft) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0C1927),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (bottomSheetCtx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'ROUND ${draft.roundNumber} IN PROGRESS',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.1,
                              color: AppColors.cyanLight,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${draft.courseName} • Hole ${draft.currentHoleNumber}',
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white70),
                      onPressed: () => Navigator.of(bottomSheetCtx).pop(),
                    ),
                  ],
                ),
                const Divider(color: AppColors.cardBorder, height: 24),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.lakeCyan.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.play_circle_fill, color: AppColors.lakeCyan, size: 28),
                  ),
                  title: const Text(
                    'RESUME ROUND',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                  subtitle: Text(
                    'Continue scoring from Hole ${draft.currentHoleNumber}',
                    style: const TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => ActiveScoringScreen(
                          roundRepository: roundRepository,
                          session: draft,
                          playerRepository: playerRepository,
                          onExit: () {
                            if (Navigator.of(context).canPop()) {
                              Navigator.of(context).pop();
                            }
                          },
                        ),
                      ),
                    );
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.duneSand.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.table_chart_outlined, color: AppColors.duneSand, size: 28),
                  ),
                  title: const Text(
                    'EDIT ROUND',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white),
                  ),
                  subtitle: const Text(
                    'Open 8-player grid to edit scores, tees, or handicaps',
                    style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () {
                    Navigator.of(bottomSheetCtx).pop();
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => ActiveScoringScreen(
                          roundRepository: roundRepository,
                          session: draft,
                          playerRepository: playerRepository,
                          onExit: () {
                            if (Navigator.of(context).canPop()) {
                              Navigator.of(context).pop();
                            }
                          },
                        ),
                      ),
                    );
                  },
                ),
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  leading: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.red.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.delete_forever, color: Colors.redAccent, size: 28),
                  ),
                  title: const Text(
                    'DELETE ROUND',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.redAccent),
                  ),
                  subtitle: const Text(
                    'Discard in-progress round and clear active draft',
                    style: TextStyle(fontSize: 14, color: Colors.white60),
                  ),
                  trailing: const Icon(Icons.chevron_right, color: Colors.white60),
                  onTap: () async {
                    Navigator.of(bottomSheetCtx).pop();
                    final confirmed = await showDialog<bool>(
                      context: context,
                      builder: (ctx) => AlertDialog(
                        title: const Text('Delete Active Round?', style: TextStyle(fontWeight: FontWeight.bold)),
                        content: const Text(
                          'Are you sure you want to delete this round in progress? All un-finalized scores will be permanently discarded.',
                          style: TextStyle(fontSize: 16),
                        ),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.of(ctx).pop(false),
                            child: const Text('Cancel'),
                          ),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(backgroundColor: Colors.redAccent),
                            onPressed: () => Navigator.of(ctx).pop(true),
                            child: const Text('Delete Round', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                          ),
                        ],
                      ),
                    );

                    if (confirmed == true) {
                      await roundRepository.clearActiveDraft();
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Active round deleted'),
                            backgroundColor: Colors.redAccent,
                          ),
                        );
                      }
                    }
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _showUnlockRoundDialog(BuildContext context) async {
    final dateFormat = DateFormat('MMM d, yyyy');
    final savedRounds = await roundRepository.getAllSavedRounds();

    if (!context.mounted) return;

    if (savedRounds.isEmpty) {
      showDialog(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Unlock a Round', style: TextStyle(fontWeight: FontWeight.bold)),
          content: const Text(
            'There are no finalized rounds yet to unlock.\n\nOnce a round is completed and finalized, you can reopen it here to edit scores, tee selections, or player handicaps.',
            style: TextStyle(fontSize: 16, height: 1.4),
          ),
          actions: [
            ElevatedButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('OK'),
            ),
          ],
        ),
      );
      return;
    }

    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0C1927),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (bottomSheetCtx) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.lock_open, color: AppColors.duneSand, size: 26),
                        SizedBox(width: 10),
                        Text(
                          'Unlock a Finalized Round',
                          style: TextStyle(
                            fontSize: 19,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      icon: const Icon(Icons.close, color: Colors.white70),
                      onPressed: () => Navigator.of(bottomSheetCtx).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Text(
                  'Select a round to unlock. This restores the 8-player scoring grid so you can adjust scores, player tees, and handicaps:',
                  style: TextStyle(fontSize: 14, color: AppColors.textSecondary),
                ),
                const Divider(color: AppColors.cardBorder, height: 20),
                Flexible(
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: savedRounds.length,
                    itemBuilder: (ctx, i) {
                      final r = savedRounds[i];
                      final playedDate = DateTime.fromMillisecondsSinceEpoch(r.datePlayed);
                      return Card(
                        margin: const EdgeInsets.symmetric(vertical: 6),
                        child: ListTile(
                          leading: Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Icon(Icons.sports_golf, color: AppColors.lakeCyan, size: 24),
                          ),
                          title: Text(
                            'Round ${r.roundNumber}: ${r.courseName}',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17),
                          ),
                          subtitle: Text(
                            '${dateFormat.format(playedDate)} • ${r.winnerName ?? 'Completed'}',
                            style: const TextStyle(fontSize: 14, color: Colors.white70),
                          ),
                          trailing: ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppColors.duneSand,
                              foregroundColor: const Color(0xFF0C1927),
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            ),
                            icon: const Icon(Icons.lock_open, size: 18),
                            label: const Text('Unlock', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            onPressed: () async {
                              Navigator.of(bottomSheetCtx).pop();
                              await _performUnlock(context, r);
                            },
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _performUnlock(BuildContext context, SavedRound r) async {
    final activeDraft = await roundRepository.getActiveDraft();
    if (activeDraft != null && context.mounted) {
      final proceed = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Replace Active Draft?', style: TextStyle(fontWeight: FontWeight.bold)),
          content: Text(
            'You currently have a round in progress (${activeDraft.courseName}, Hole ${activeDraft.currentHoleNumber}).\n\nUnlocking Round ${r.roundNumber} will replace the active draft. Do you want to continue?',
            style: const TextStyle(fontSize: 16),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: AppColors.duneSand, foregroundColor: Colors.black),
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Unlock & Replace Draft', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      );
      if (proceed != true) return;
    }

    final session = await roundRepository.unlockSavedRound(r.id);
    if (session != null && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('🔓 Round ${r.roundNumber} unlocked! You can now edit scores, tees, and player handicaps.'),
          backgroundColor: const Color(0xFF0F3224),
          duration: const Duration(seconds: 3),
        ),
      );

      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => ActiveScoringScreen(
            roundRepository: roundRepository,
            session: session,
            playerRepository: playerRepository,
            onExit: () {
              if (Navigator.of(context).canPop()) {
                Navigator.of(context).pop();
              }
            },
          ),
        ),
      );
    }
  }
}

class _WebsiteSummaryCard extends StatefulWidget {
  const _WebsiteSummaryCard();

  @override
  State<_WebsiteSummaryCard> createState() => _WebsiteSummaryCardState();
}

class _WebsiteSummaryCardState extends State<_WebsiteSummaryCard> {
  late Future<List<String>> _linksFuture;

  @override
  void initState() {
    super.initState();
    _loadLinks();
  }

  void _loadLinks() {
    _linksFuture = Future.wait([
      AppSettingsService.getWebsiteUrl(),
      AppSettingsService.getTinyUrl(),
    ]);
  }

  Future<void> _editLinks() async {
    final changed = await EditWebsiteLinksDialog.show(context);
    if (changed == true && mounted) {
      setState(() {
        _loadLinks();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Row(
            children: [
              Icon(Icons.check_circle_outline, color: Colors.greenAccent, size: 20),
              SizedBox(width: 8),
              Expanded(child: Text('Website links updated successfully!')),
            ],
          ),
          backgroundColor: Color(0xFF0F3224),
          duration: Duration(seconds: 2),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<String>>(
      future: _linksFuture,
      builder: (context, snapshot) {
        final urls = snapshot.data ?? [
          AppSettingsService.defaultWebsiteUrl,
          AppSettingsService.defaultTinyUrl,
        ];
        final webUrl = urls[0];
        final tinyUrl = urls[1];

        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF0A2218), Color(0xFF04110A)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.lakeCyan.withValues(alpha: 0.7), width: 1.5),
            boxShadow: [
              BoxShadow(
                color: AppColors.lakeCyan.withValues(alpha: 0.15),
                blurRadius: 14,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.lakeCyan.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.public, color: AppColors.lakeCyan, size: 22),
                      ),
                      const SizedBox(width: 10),
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'WEBSITE SUMMARY',
                            style: TextStyle(
                              color: AppColors.cyanLight,
                              fontWeight: FontWeight.w900,
                              fontSize: 14,
                              letterSpacing: 1.2,
                            ),
                          ),
                          Text(
                            'Live Web Leaderboard & Pairings',
                            style: TextStyle(color: Colors.white70, fontSize: 12),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.edit_note, color: AppColors.cyanLight, size: 24),
                        tooltip: 'Edit Website / TinyURL',
                        onPressed: _editLinks,
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.green.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.greenAccent),
                        ),
                        child: const Row(
                          children: [
                            Icon(Icons.fiber_manual_record, color: Colors.greenAccent, size: 10),
                            SizedBox(width: 4),
                            Text(
                              'ONLINE',
                              style: TextStyle(
                                color: Colors.greenAccent,
                                fontWeight: FontWeight.w900,
                                fontSize: 11,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const Text(
                'All 8 players can open this website on any phone or browser to see real-time cumulative standings, preliminary pairings, birdie pots, and detailed scorecards.',
                style: TextStyle(color: Colors.white, fontSize: 13, height: 1.4),
              ),
              const SizedBox(height: 12),
              InkWell(
                onTap: _editLinks,
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.35),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppColors.lakeCyan.withValues(alpha: 0.3)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.public, size: 16, color: AppColors.lakeCyan),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              webUrl,
                              style: const TextStyle(
                                color: AppColors.cyanLight,
                                fontFamily: 'monospace',
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 4),
                          const Icon(Icons.edit, size: 14, color: AppColors.cyanLight),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          const Icon(Icons.bolt, size: 16, color: AppColors.duneSand),
                          const SizedBox(width: 8),
                          const Text(
                            'Short Link: ',
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          Expanded(
                            child: Text(
                              tinyUrl,
                              style: const TextStyle(
                                color: AppColors.duneSand,
                                fontFamily: 'monospace',
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 4),
                          const Icon(Icons.edit, size: 14, color: AppColors.duneSand),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  icon: const Icon(Icons.open_in_browser, size: 20, color: Color(0xFF04110A)),
                  label: const Text(
                    'OPEN SITE',
                    style: TextStyle(
                      fontWeight: FontWeight.w900,
                      color: Color(0xFF04110A),
                      fontSize: 14,
                      letterSpacing: 0.8,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.cyanLight,
                    elevation: 3,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  onPressed: () async {
                    final target = webUrl.isNotEmpty ? webUrl : tinyUrl;
                    final parsed = Uri.parse(target);
                    final uri = parsed.host.contains('github.io')
                        ? parsed.replace(
                            queryParameters: {
                              ...parsed.queryParameters,
                              'v': DateTime.now()
                                  .millisecondsSinceEpoch
                                  .toString(),
                            },
                          )
                        : parsed;
                    try {
                      final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
                      if (!launched && context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Could not open browser for $target'),
                            backgroundColor: Colors.redAccent,
                          ),
                        );
                      }
                    } catch (e) {
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Error launching browser: $e'),
                            backgroundColor: Colors.redAccent,
                          ),
                        );
                      }
                    }
                  },
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.copy_rounded, size: 18, color: AppColors.cyanLight),
                      label: const Text(
                        'COPY URL',
                        style: TextStyle(fontWeight: FontWeight.w800, color: AppColors.cyanLight, fontSize: 13),
                      ),
                      style: OutlinedButton.styleFrom(
                        side: const BorderSide(color: AppColors.lakeCyan, width: 1.2),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                      ),
                      onPressed: () async {
                        final copyText = tinyUrl.isNotEmpty ? tinyUrl : webUrl;
                        await Clipboard.setData(ClipboardData(text: copyText));
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Row(
                                children: [
                                  const Icon(Icons.check_circle_outline, color: Colors.greenAccent, size: 20),
                                  SizedBox(width: 8),
                                  Expanded(
                                    child: Text('Copied ($copyText) to clipboard!'),
                                  ),
                                ],
                              ),
                              backgroundColor: const Color(0xFF0F3224),
                              duration: const Duration(seconds: 2),
                            ),
                          );
                        }
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.share, size: 18, color: AppColors.cyanLight),
                      label: const Text(
                        'SHARE',
                        style: TextStyle(fontWeight: FontWeight.w800, color: AppColors.cyanLight, fontSize: 13),
                      ),
                      style: OutlinedButton.styleFrom(
                        side: const BorderSide(color: AppColors.lakeCyan, width: 1.2),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                      ),
                      onPressed: () {
                        final shareUrl = tinyUrl.isNotEmpty ? tinyUrl : webUrl;
                        Share.share(
                          'Arcadia Bluffs Trip 2027 Live Standings & Tournament Summary:\n$shareUrl',
                          subject: 'Arcadia Bluffs Trip 2027 Standings',
                        );
                      },
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      icon: const Icon(Icons.edit, size: 18, color: AppColors.duneSand),
                      label: const Text(
                        'EDIT',
                        style: TextStyle(fontWeight: FontWeight.w800, color: AppColors.duneSand, fontSize: 13),
                      ),
                      style: OutlinedButton.styleFrom(
                        side: const BorderSide(color: AppColors.duneSand, width: 1.2),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        padding: const EdgeInsets.symmetric(vertical: 11),
                      ),
                      onPressed: _editLinks,
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

