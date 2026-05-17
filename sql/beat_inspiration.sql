/*
 Navicat Premium Data Transfer

 Source Server         : localhost
 Source Server Type    : MySQL
 Source Server Version : 80044 (8.0.44)
 Source Host           : localhost:3306
 Source Schema         : beat_inspiration

 Target Server Type    : MySQL
 Target Server Version : 80044 (8.0.44)
 File Encoding         : 65001

 Date: 18/05/2026 04:13:36
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for drum_fills
-- ----------------------------
DROP TABLE IF EXISTS `drum_fills`;
CREATE TABLE `drum_fills`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `style_id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `instrument` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `midi_note` int NOT NULL,
  `trigger_bar` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `steps` json NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `style_id`(`style_id` ASC) USING BTREE,
  CONSTRAINT `drum_fills_ibfk_1` FOREIGN KEY (`style_id`) REFERENCES `style_presets` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of drum_fills
-- ----------------------------

-- ----------------------------
-- Table structure for drum_templates
-- ----------------------------
DROP TABLE IF EXISTS `drum_templates`;
CREATE TABLE `drum_templates`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `style_id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `instrument` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `midi_note` int NOT NULL,
  `bar_length` int NULL DEFAULT 1,
  `grid_division` int NULL DEFAULT 16,
  `steps` json NOT NULL,
  `swing` double NULL DEFAULT 0,
  `humanize_amount` double NULL DEFAULT 0.05,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `is_active` tinyint NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `style_id`(`style_id` ASC) USING BTREE,
  CONSTRAINT `drum_templates_ibfk_1` FOREIGN KEY (`style_id`) REFERENCES `style_presets` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 58 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of drum_templates
-- ----------------------------
INSERT INTO `drum_templates` VALUES (1, 'jazz-hiphop', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 95}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.5, \"ghost\": true}, {\"pos\": 8, \"vel\": 100}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.4, \"ghost\": true}, {\"pos\": 13, \"vel\": 0, \"prob\": 0.25, \"ghost\": true}]', 0.25, 0.08, 'Jazz-influenced kick: loose but grounded, hits on 1 and 3 with occasional pickup on 2.5', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (2, 'jazz-hiphop', 'snare', 38, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 3, \"vel\": 0, \"prob\": 0.4, \"ghost\": true}, {\"pos\": 4, \"vel\": 105}, {\"pos\": 5, \"vel\": 0, \"prob\": 0.35, \"ghost\": true}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 7, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 11, \"vel\": 0, \"prob\": 0.4, \"ghost\": true}, {\"pos\": 12, \"vel\": 105}, {\"pos\": 13, \"vel\": 0, \"prob\": 0.35, \"ghost\": true}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 15, \"vel\": 0, \"prob\": 0.4, \"ghost\": true}]', 0.25, 0.08, 'Heavy snare on 2 and 4 with ghost notes between. Jazz-influenced rimshots optional.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (3, 'jazz-hiphop', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 80}, {\"pos\": 2, \"vel\": 65}, {\"pos\": 4, \"vel\": 75}, {\"pos\": 6, \"vel\": 60}, {\"pos\": 8, \"vel\": 80}, {\"pos\": 10, \"vel\": 65}, {\"pos\": 12, \"vel\": 75}, {\"pos\": 14, \"vel\": 60}]', 0.3, 0.1, 'Swung 8th notes with heavy swing. Ride cymbal (51) can substitute. Open hat (46) on beat 1 of some bars.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (4, 'jazz-hiphop', 'percussion', 70, 1, 16, '[{\"pos\": 2, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.4}]', 0.2, 0.08, 'Sparse shaker/maracas. Adds texture on choruses. Very subtle.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (5, 'lofi-hiphop', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 90}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 7, \"vel\": 30, \"ghost\": true}, {\"pos\": 8, \"vel\": 85}]', 0.2, 0.1, 'Warm, dusty kick on 1 and 3. Slightly laid-back feel. Occasional double kick on beat 3.5.', 1, '2026-05-17 17:30:50', '2026-05-17 19:47:10');
INSERT INTO `drum_templates` VALUES (6, 'lofi-hiphop', 'snare', 38, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.25, \"ghost\": true}, {\"pos\": 3, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 4, \"vel\": 85}, {\"pos\": 5, \"vel\": 0, \"prob\": 0.25, \"ghost\": true}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 7, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.25, \"ghost\": true}, {\"pos\": 11, \"vel\": 0, \"prob\": 0.35, \"ghost\": true}, {\"pos\": 12, \"vel\": 85}, {\"pos\": 13, \"vel\": 0, \"prob\": 0.25, \"ghost\": true}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 15, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}]', 0.2, 0.12, 'Soft crack on 2 and 4. Ghost notes between backbeats at vel 25-40. Dusty, lo-fi texture.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (7, 'lofi-hiphop', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 65}, {\"pos\": 2, \"vel\": 55}, {\"pos\": 4, \"vel\": 65}, {\"pos\": 6, \"vel\": 55}, {\"pos\": 8, \"vel\": 65}, {\"pos\": 10, \"vel\": 55}, {\"pos\": 12, \"vel\": 65}, {\"pos\": 14, \"vel\": 55}]', 0.25, 0.1, 'Swung 8th notes with filtered tone. 16th note fills at end of 4-bar and 8-bar phrases.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (8, 'lofi-hiphop', 'percussion', 54, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.15}]', 0.2, 0.1, 'Subtle vinyl crackle feel. Light shaker or tambourine on choruses.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (9, 'east-coast', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 110}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 7, \"vel\": 30, \"ghost\": true}, {\"pos\": 8, \"vel\": 100, \"ghost\": false}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 11, \"vel\": 30, \"ghost\": true}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 16, \"vel\": 100, \"ghost\": false}, {\"pos\": 26, \"vel\": 100, \"ghost\": false}, {\"pos\": 32, \"vel\": 100, \"ghost\": false}, {\"pos\": 39, \"vel\": 30, \"ghost\": true}, {\"pos\": 40, \"vel\": 100, \"ghost\": false}, {\"pos\": 43, \"vel\": 30, \"ghost\": true}, {\"pos\": 48, \"vel\": 100, \"ghost\": false}, {\"pos\": 58, \"vel\": 100, \"ghost\": false}]', 0.15, 0.05, 'Hard-hitting NY kick. Aggressive on 1 and 3, with punchy attack. Occasional 16th pickup.', 1, '2026-05-17 17:30:50', '2026-05-18 01:00:25');
INSERT INTO `drum_templates` VALUES (10, 'east-coast', 'snare', 38, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 4, \"vel\": 110}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 12, \"vel\": 110}, {\"pos\": 20, \"vel\": 100, \"ghost\": false}, {\"pos\": 28, \"vel\": 100, \"ghost\": false}, {\"pos\": 36, \"vel\": 100, \"ghost\": false}, {\"pos\": 44, \"vel\": 100, \"ghost\": false}, {\"pos\": 52, \"vel\": 100, \"ghost\": false}, {\"pos\": 60, \"vel\": 100, \"ghost\": false}]', 0.15, 0.05, 'Crisp, hard snare on 2 and 4. Very few ghost notes — East Coast is about power.', 1, '2026-05-17 17:30:50', '2026-05-18 01:00:25');
INSERT INTO `drum_templates` VALUES (11, 'east-coast', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 85}, {\"pos\": 2, \"vel\": 75}, {\"pos\": 4, \"vel\": 85}, {\"pos\": 6, \"vel\": 75}, {\"pos\": 8, \"vel\": 85}, {\"pos\": 10, \"vel\": 75}, {\"pos\": 12, \"vel\": 85}, {\"pos\": 14, \"vel\": 75}, {\"pos\": 16, \"vel\": 100, \"ghost\": false}, {\"pos\": 18, \"vel\": 100, \"ghost\": false}, {\"pos\": 20, \"vel\": 100, \"ghost\": false}, {\"pos\": 22, \"vel\": 100, \"ghost\": false}, {\"pos\": 24, \"vel\": 100, \"ghost\": false}, {\"pos\": 26, \"vel\": 100, \"ghost\": false}, {\"pos\": 28, \"vel\": 100, \"ghost\": false}, {\"pos\": 30, \"vel\": 100, \"ghost\": false}, {\"pos\": 32, \"vel\": 100, \"ghost\": false}, {\"pos\": 34, \"vel\": 100, \"ghost\": false}, {\"pos\": 36, \"vel\": 100, \"ghost\": false}, {\"pos\": 38, \"vel\": 100, \"ghost\": false}, {\"pos\": 40, \"vel\": 100, \"ghost\": false}, {\"pos\": 42, \"vel\": 100, \"ghost\": false}, {\"pos\": 44, \"vel\": 100, \"ghost\": false}, {\"pos\": 46, \"vel\": 100, \"ghost\": false}, {\"pos\": 48, \"vel\": 100, \"ghost\": false}, {\"pos\": 50, \"vel\": 100, \"ghost\": false}, {\"pos\": 52, \"vel\": 100, \"ghost\": false}, {\"pos\": 54, \"vel\": 100, \"ghost\": false}, {\"pos\": 56, \"vel\": 100, \"ghost\": false}, {\"pos\": 58, \"vel\": 100, \"ghost\": false}, {\"pos\": 60, \"vel\": 100, \"ghost\": false}, {\"pos\": 62, \"vel\": 100, \"ghost\": false}]', 0.1, 0.05, 'Straight 8th notes, aggressive. Open hat on beat 4 of bar 4 and bar 8.', 1, '2026-05-17 17:30:50', '2026-05-18 01:00:25');
INSERT INTO `drum_templates` VALUES (13, 'new-boom-bap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 100}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 5, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 8, \"vel\": 95}, {\"pos\": 11, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 13, \"vel\": 0, \"prob\": 0.15}]', 0.1, 0.05, 'Clean modern boom bap kick. Defined 1 and 3 with occasional syncopation.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (14, 'new-boom-bap', 'snare', 38, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 4, \"vel\": 100}, {\"pos\": 5, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.15, \"ghost\": true}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 12, \"vel\": 100}, {\"pos\": 13, \"vel\": 0, \"prob\": 0.2, \"ghost\": true}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.15, \"ghost\": true}]', 0.1, 0.05, 'Tight snare on 2 and 4 with controlled ghost notes between.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (15, 'new-boom-bap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 75}, {\"pos\": 2, \"vel\": 65}, {\"pos\": 4, \"vel\": 75}, {\"pos\": 6, \"vel\": 65}, {\"pos\": 8, \"vel\": 75}, {\"pos\": 10, \"vel\": 65}, {\"pos\": 12, \"vel\": 75}, {\"pos\": 14, \"vel\": 65}]', 0.12, 0.05, '8th note hi-hats with slight swing. Clean and precise.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (16, 'new-boom-bap', 'percussion', 70, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.2}]', 0.1, 0.05, 'Light shaker on choruses, very subtle in verses.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (17, 'hardcore', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 115}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.35}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 8, \"vel\": 110}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.35}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.25}]', 0.05, 0.03, 'Aggressive, distorted kick. Heavy on all downbeats. Double kicks on beat 3 common.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (18, 'hardcore', 'snare', 38, 1, 16, '[{\"pos\": 4, \"vel\": 115}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 12, \"vel\": 115}]', 0.05, 0.03, 'Hard-hitting snare with rimshot blend. Powerful backbeat.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (19, 'hardcore', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 90}, {\"pos\": 1, \"vel\": 75}, {\"pos\": 2, \"vel\": 80}, {\"pos\": 3, \"vel\": 75}, {\"pos\": 4, \"vel\": 85}, {\"pos\": 5, \"vel\": 75}, {\"pos\": 6, \"vel\": 80}, {\"pos\": 7, \"vel\": 75}, {\"pos\": 8, \"vel\": 90}, {\"pos\": 9, \"vel\": 75}, {\"pos\": 10, \"vel\": 80}, {\"pos\": 11, \"vel\": 75}, {\"pos\": 12, \"vel\": 85}, {\"pos\": 13, \"vel\": 75}, {\"pos\": 14, \"vel\": 80}, {\"pos\": 15, \"vel\": 75}]', 0.05, 0.03, 'Aggressive 16th note patterns. Open hat on offbeats.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (20, 'hardcore', 'percussion', 56, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.25}]', 0.05, 0.03, 'Cowbell on beat 1 of every 4 bars. Aggressive energy.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (21, 'drill', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 127}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 8, \"vel\": 127}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.6}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.7}]', 0.05, 0.03, 'UK Drill signature kick: heavy 808 on 1, with sliding/pitch-bent kicks. Quick rolls before snare hits.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (22, 'drill', 'snare', 38, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.1}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.3, \"ghost\": true}, {\"pos\": 8, \"vel\": 115}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.5, \"ghost\": true}]', 0.05, 0.03, 'Signature Drill snare on beat 3. Rapid snare rolls and fills crossing bar lines. Heavy rimshot style.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (23, 'drill', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 85}, {\"pos\": 1, \"vel\": 70}, {\"pos\": 2, \"vel\": 75}, {\"pos\": 3, \"vel\": 70}, {\"pos\": 4, \"vel\": 80}, {\"pos\": 5, \"vel\": 70}, {\"pos\": 6, \"vel\": 75}, {\"pos\": 7, \"vel\": 70}, {\"pos\": 8, \"vel\": 85}, {\"pos\": 9, \"vel\": 70}, {\"pos\": 10, \"vel\": 75}, {\"pos\": 11, \"vel\": 70}, {\"pos\": 12, \"vel\": 80}, {\"pos\": 13, \"vel\": 70}, {\"pos\": 14, \"vel\": 75}, {\"pos\": 15, \"vel\": 70}]', 0, 0.02, 'Ultra-fast 16th/32nd note hats. Triplet rolls. Stutter patterns. Open hat accents on offbeats.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (24, 'drill', 'percussion', 37, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.3}]', 0, 0.02, 'Rimshot for additional rhythmic layer. Sparse, only on key hits.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (25, 'dark-trap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 127}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.6}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.7}]', 0, 0.03, 'Heavy 808 with long decay. Sparse pattern — space is key. Sub-heavy, often with distortion.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (26, 'dark-trap', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 110}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 28, \"vel\": 100, \"ghost\": false}, {\"pos\": 44, \"vel\": 100, \"ghost\": false}, {\"pos\": 60, \"vel\": 100, \"ghost\": false}]', 0, 0.03, 'Dark, reverb-heavy snare/clap on beat 3. Can be substituted with clap (39) for darker vibe.', 1, '2026-05-17 17:30:50', '2026-05-17 18:28:15');
INSERT INTO `drum_templates` VALUES (27, 'dark-trap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 75}, {\"pos\": 2, \"vel\": 55}, {\"pos\": 4, \"vel\": 70}, {\"pos\": 6, \"vel\": 55}, {\"pos\": 8, \"vel\": 75}, {\"pos\": 10, \"vel\": 55}, {\"pos\": 12, \"vel\": 70}, {\"pos\": 14, \"vel\": 55}, {\"pos\": 16, \"vel\": 100, \"ghost\": false}, {\"pos\": 18, \"vel\": 100, \"ghost\": false}, {\"pos\": 20, \"vel\": 100, \"ghost\": false}, {\"pos\": 22, \"vel\": 100, \"ghost\": false}, {\"pos\": 24, \"vel\": 100, \"ghost\": false}, {\"pos\": 26, \"vel\": 100, \"ghost\": false}, {\"pos\": 28, \"vel\": 100, \"ghost\": false}, {\"pos\": 30, \"vel\": 100, \"ghost\": false}, {\"pos\": 32, \"vel\": 100, \"ghost\": false}, {\"pos\": 34, \"vel\": 100, \"ghost\": false}, {\"pos\": 36, \"vel\": 100, \"ghost\": false}, {\"pos\": 38, \"vel\": 100, \"ghost\": false}, {\"pos\": 40, \"vel\": 100, \"ghost\": false}, {\"pos\": 42, \"vel\": 100, \"ghost\": false}, {\"pos\": 44, \"vel\": 100, \"ghost\": false}, {\"pos\": 46, \"vel\": 100, \"ghost\": false}, {\"pos\": 48, \"vel\": 100, \"ghost\": false}, {\"pos\": 50, \"vel\": 100, \"ghost\": false}, {\"pos\": 52, \"vel\": 100, \"ghost\": false}, {\"pos\": 54, \"vel\": 100, \"ghost\": false}, {\"pos\": 56, \"vel\": 100, \"ghost\": false}, {\"pos\": 58, \"vel\": 100, \"ghost\": false}, {\"pos\": 60, \"vel\": 100, \"ghost\": false}, {\"pos\": 62, \"vel\": 100, \"ghost\": false}]', 0, 0.03, 'Machine-gun 16th notes, often with velocity ramps. Triplet fills before beat 1.', 1, '2026-05-17 17:30:50', '2026-05-17 18:28:15');
INSERT INTO `drum_templates` VALUES (28, 'dark-trap', 'percussion', 49, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.1}]', 0, 0.03, 'Crash cymbal on beat 1 of new sections. Very sparse.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (29, 'rage', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 127}, {\"pos\": 1, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 4, \"vel\": 127}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 8, \"vel\": 127}, {\"pos\": 9, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 12, \"vel\": 127}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.6}]', 0, 0.02, 'Distorted 808 kick, heavy and prominent. Power on every downbeat with 16th note rolls.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (30, 'rage', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 120}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.2}]', 0, 0.02, 'Loud, distorted clap/snare hybrid on beat 3. Aggressive rimshots on fills.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (31, 'rage', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 80}, {\"pos\": 1, \"vel\": 65}, {\"pos\": 2, \"vel\": 70}, {\"pos\": 3, \"vel\": 65}, {\"pos\": 4, \"vel\": 75}, {\"pos\": 5, \"vel\": 65}, {\"pos\": 6, \"vel\": 70}, {\"pos\": 7, \"vel\": 65}, {\"pos\": 8, \"vel\": 80}, {\"pos\": 9, \"vel\": 65}, {\"pos\": 10, \"vel\": 70}, {\"pos\": 11, \"vel\": 65}, {\"pos\": 12, \"vel\": 75}, {\"pos\": 13, \"vel\": 65}, {\"pos\": 14, \"vel\": 70}, {\"pos\": 15, \"vel\": 65}]', 0, 0.02, 'Insane 16th/32nd note speed. Velocity automation for dynamics. Open hat rolls.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (32, 'rage', 'percussion', 49, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.12}]', 0, 0.02, 'Crash on beat 1 of every 8 bars. Impact-heavy.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (33, 'emo-rap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 100}, {\"pos\": 3, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 15, \"vel\": 0, \"prob\": 0.5}]', 0.05, 0.05, 'Emotional 808 patterns. Melodic kick with pitch bends. More melodic than aggressive.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (34, 'emo-rap', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 100}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.3}]', 0.05, 0.05, 'Emotional snare/clap on beat 3. Can be layered with finger snaps.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (35, 'emo-rap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 70}, {\"pos\": 2, \"vel\": 60}, {\"pos\": 4, \"vel\": 65}, {\"pos\": 6, \"vel\": 55}, {\"pos\": 8, \"vel\": 70}, {\"pos\": 10, \"vel\": 60}, {\"pos\": 12, \"vel\": 65}, {\"pos\": 14, \"vel\": 55}]', 0.1, 0.06, 'Slightly swung hi-hats with melodic velocity patterns. Open hat for accents.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (36, 'emo-rap', 'percussion', 70, 1, 16, '[{\"pos\": 2, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.2}]', 0.1, 0.06, 'Subtle shaker in emotional sections. Very light.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (37, 'cloud-rap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 90}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 32, \"vel\": 100, \"ghost\": false}]', 0.05, 0.08, 'Washed-out, reverb-heavy 808. Slow attack, ambient decay. Sparse placement.', 1, '2026-05-17 17:30:50', '2026-05-18 00:43:23');
INSERT INTO `drum_templates` VALUES (38, 'cloud-rap', 'snare', 38, 1, 16, '[{\"pos\": 4, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 8, \"vel\": 85}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 24, \"vel\": 100, \"ghost\": false}, {\"pos\": 40, \"vel\": 100, \"ghost\": false}, {\"pos\": 56, \"vel\": 100, \"ghost\": false}]', 0.05, 0.08, 'Soft, ambient snare. Heavy reverb. Often delayed or double-hit.', 1, '2026-05-17 17:30:50', '2026-05-17 18:32:44');
INSERT INTO `drum_templates` VALUES (39, 'cloud-rap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 55}, {\"pos\": 2, \"vel\": 100, \"ghost\": false}, {\"pos\": 4, \"vel\": 50}, {\"pos\": 6, \"vel\": 100, \"ghost\": false}, {\"pos\": 8, \"vel\": 55}, {\"pos\": 10, \"vel\": 100, \"ghost\": false}, {\"pos\": 12, \"vel\": 50}, {\"pos\": 14, \"vel\": 100, \"ghost\": false}, {\"pos\": 16, \"vel\": 100, \"ghost\": false}, {\"pos\": 18, \"vel\": 100, \"ghost\": false}, {\"pos\": 20, \"vel\": 100, \"ghost\": false}, {\"pos\": 22, \"vel\": 100, \"ghost\": false}, {\"pos\": 24, \"vel\": 100, \"ghost\": false}, {\"pos\": 26, \"vel\": 100, \"ghost\": false}, {\"pos\": 28, \"vel\": 100, \"ghost\": false}, {\"pos\": 30, \"vel\": 100, \"ghost\": false}, {\"pos\": 32, \"vel\": 100, \"ghost\": false}, {\"pos\": 34, \"vel\": 100, \"ghost\": false}, {\"pos\": 36, \"vel\": 100, \"ghost\": false}, {\"pos\": 38, \"vel\": 100, \"ghost\": false}, {\"pos\": 40, \"vel\": 100, \"ghost\": false}, {\"pos\": 42, \"vel\": 100, \"ghost\": false}, {\"pos\": 44, \"vel\": 100, \"ghost\": false}, {\"pos\": 46, \"vel\": 100, \"ghost\": false}, {\"pos\": 48, \"vel\": 100, \"ghost\": false}, {\"pos\": 50, \"vel\": 100, \"ghost\": false}, {\"pos\": 52, \"vel\": 100, \"ghost\": false}, {\"pos\": 54, \"vel\": 100, \"ghost\": false}, {\"pos\": 56, \"vel\": 100, \"ghost\": false}, {\"pos\": 58, \"vel\": 100, \"ghost\": false}, {\"pos\": 60, \"vel\": 100, \"ghost\": false}, {\"pos\": 62, \"vel\": 100, \"ghost\": false}]', 0.1, 0.08, 'Filtered, lo-fi hats. Sparse, with reverb. Not the driving element.', 1, '2026-05-17 17:30:50', '2026-05-17 18:32:44');
INSERT INTO `drum_templates` VALUES (41, 'memphis', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 127}, {\"pos\": 2, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 4, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 8, \"vel\": 127}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.4}]', 0, 0.02, 'Old school Memphis 808 pattern. Repetitive, hypnotic. Heavy on beat 1 with rolling 16ths.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (42, 'memphis', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 115}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.3}]', 0, 0.02, 'Crunchy clap (39) or snare on beat 3. Fast 32nd rolls common in fills.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (43, 'memphis', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 85}, {\"pos\": 1, \"vel\": 70}, {\"pos\": 2, \"vel\": 80}, {\"pos\": 3, \"vel\": 70}, {\"pos\": 4, \"vel\": 85}, {\"pos\": 5, \"vel\": 70}, {\"pos\": 6, \"vel\": 80}, {\"pos\": 7, \"vel\": 70}, {\"pos\": 8, \"vel\": 85}, {\"pos\": 9, \"vel\": 70}, {\"pos\": 10, \"vel\": 80}, {\"pos\": 11, \"vel\": 70}, {\"pos\": 12, \"vel\": 85}, {\"pos\": 13, \"vel\": 70}, {\"pos\": 14, \"vel\": 80}, {\"pos\": 15, \"vel\": 70}]', 0, 0.02, 'Sharp, crisp hi-hats. 16th note straight pattern. Triplet rolls.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (44, 'memphis', 'percussion', 56, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.5}]', 0, 0.02, 'Cowbell on beat 1 of every 2 bars. Memphis signature.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (45, 'plugg', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 100}, {\"pos\": 3, \"vel\": 0, \"prob\": 0.35}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 8, \"vel\": 95}, {\"pos\": 11, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.5}]', 0.05, 0.05, 'Bouncy, elastic 808. Lighter touch than drill. Syncopated placements with space.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (46, 'plugg', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 95}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.2}]', 0.05, 0.05, 'Clean snare or rim click. Light, bouncy. On beat 3. Can use rim (37) for verses.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (47, 'plugg', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 65}, {\"pos\": 2, \"vel\": 55}, {\"pos\": 4, \"vel\": 60}, {\"pos\": 6, \"vel\": 50}, {\"pos\": 8, \"vel\": 65}, {\"pos\": 10, \"vel\": 55}, {\"pos\": 12, \"vel\": 60}, {\"pos\": 14, \"vel\": 50}]', 0.1, 0.05, 'Light, airy hi-hats. Slight swing. Open hat accents on offbeats.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (48, 'plugg', 'percussion', 39, 1, 16, '[{\"pos\": 4, \"vel\": 0, \"prob\": 0.15}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.15}]', 0.1, 0.05, 'Finger snaps or light clap for texture. Very subtle.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (49, 'melodic-rap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 100}, {\"pos\": 3, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.5}, {\"pos\": 11, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.5}]', 0.05, 0.04, 'Melodic trap kick. Supports the song, doesn\'t dominate. Sparse, clean.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (50, 'melodic-rap', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 105}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.25}]', 0.05, 0.04, 'Punchy snare/clap on beat 3. Supports the vocal. Can use multiple clap layers.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (51, 'melodic-rap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 70}, {\"pos\": 2, \"vel\": 60}, {\"pos\": 4, \"vel\": 65}, {\"pos\": 6, \"vel\": 55}, {\"pos\": 8, \"vel\": 70}, {\"pos\": 10, \"vel\": 60}, {\"pos\": 12, \"vel\": 65}, {\"pos\": 14, \"vel\": 55}]', 0.08, 0.04, 'Melodic hi-hat patterns with velocity variations. Triplet accents.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (52, 'melodic-rap', 'percussion', 70, 1, 16, '[{\"pos\": 2, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 10, \"vel\": 0, \"prob\": 0.25}, {\"pos\": 14, \"vel\": 0, \"prob\": 0.25}]', 0.08, 0.04, 'Subtle shaker or cabasa for groove texture.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (53, 'pop-trap', 'kick', 36, 1, 16, '[{\"pos\": 0, \"vel\": 105}, {\"pos\": 6, \"vel\": 0, \"prob\": 0.4}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.3}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.35}, {\"pos\": 15, \"vel\": 0, \"prob\": 0.3}]', 0.05, 0.03, 'Clean, polished 808. Radio-friendly. Defined hits with space for vocals.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (54, 'pop-trap', 'snare', 38, 1, 16, '[{\"pos\": 8, \"vel\": 110}, {\"pos\": 12, \"vel\": 0, \"prob\": 0.15}]', 0.05, 0.03, 'Bright, punchy clap (39) on beat 3. Radio mix. Can layer with finger snap (70).', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (55, 'pop-trap', 'hihat', 42, 1, 16, '[{\"pos\": 0, \"vel\": 75}, {\"pos\": 2, \"vel\": 65}, {\"pos\": 4, \"vel\": 75}, {\"pos\": 6, \"vel\": 65}, {\"pos\": 8, \"vel\": 75}, {\"pos\": 10, \"vel\": 65}, {\"pos\": 12, \"vel\": 75}, {\"pos\": 14, \"vel\": 65}]', 0.05, 0.03, 'Crisp 8th notes with occasional 16th fills at end of phrases.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (56, 'pop-trap', 'percussion', 54, 1, 16, '[{\"pos\": 0, \"vel\": 0, \"prob\": 0.2}, {\"pos\": 8, \"vel\": 0, \"prob\": 0.2}]', 0.05, 0.03, 'Tambourine on choruses. Clean, radio-ready.', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `drum_templates` VALUES (57, 'east-coast', 'oh', 46, 1, 16, '[{\"pos\": 55, \"vel\": 100, \"ghost\": false}]', 0, 0.05, '', 1, '2026-05-17 19:27:08', '2026-05-18 01:00:25');

-- ----------------------------
-- Table structure for instrument_presets
-- ----------------------------
DROP TABLE IF EXISTS `instrument_presets`;
CREATE TABLE `instrument_presets`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `style_id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `role` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `gm_program` int NOT NULL,
  `gm_name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `priority` int NULL DEFAULT 0,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `style_id`(`style_id` ASC) USING BTREE,
  CONSTRAINT `instrument_presets_ibfk_1` FOREIGN KEY (`style_id`) REFERENCES `style_presets` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 189 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of instrument_presets
-- ----------------------------
INSERT INTO `instrument_presets` VALUES (1, 'jazz-hiphop', 'chords', 0, '5: Rhodes EP', 0);
INSERT INTO `instrument_presets` VALUES (2, 'jazz-hiphop', 'chords', 0, '1: Bright Piano', 1);
INSERT INTO `instrument_presets` VALUES (3, 'jazz-hiphop', 'chords', 0, '27: Jazz Guitar', 2);
INSERT INTO `instrument_presets` VALUES (4, 'jazz-hiphop', 'chords', 0, '12: Vibraphone', 3);
INSERT INTO `instrument_presets` VALUES (5, 'jazz-hiphop', 'melody', 0, '65: Alto Sax', 0);
INSERT INTO `instrument_presets` VALUES (6, 'jazz-hiphop', 'melody', 0, '66: Tenor Sax', 1);
INSERT INTO `instrument_presets` VALUES (7, 'jazz-hiphop', 'melody', 0, '73: Flute', 2);
INSERT INTO `instrument_presets` VALUES (8, 'jazz-hiphop', 'melody', 0, '75: Pan Flute', 3);
INSERT INTO `instrument_presets` VALUES (9, 'jazz-hiphop', 'bass', 0, '33: Finger Bass', 0);
INSERT INTO `instrument_presets` VALUES (10, 'jazz-hiphop', 'bass', 0, '32: Acoustic Bass', 1);
INSERT INTO `instrument_presets` VALUES (11, 'jazz-hiphop', 'bass', 0, '36: Fretless Bass', 2);
INSERT INTO `instrument_presets` VALUES (12, 'jazz-hiphop', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (13, 'jazz-hiphop', 'pad', 0, '95: Halo Pad', 1);
INSERT INTO `instrument_presets` VALUES (14, 'jazz-hiphop', 'pad', 0, '50: Synth Strings', 2);
INSERT INTO `instrument_presets` VALUES (15, 'lofi-hiphop', 'chords', 0, '5: Rhodes EP', 0);
INSERT INTO `instrument_presets` VALUES (16, 'lofi-hiphop', 'chords', 0, '89: Warm Pad', 1);
INSERT INTO `instrument_presets` VALUES (17, 'lofi-hiphop', 'chords', 0, '27: Jazz Guitar', 2);
INSERT INTO `instrument_presets` VALUES (18, 'lofi-hiphop', 'chords', 0, '12: Vibraphone', 3);
INSERT INTO `instrument_presets` VALUES (19, 'lofi-hiphop', 'melody', 0, '75: Pan Flute', 0);
INSERT INTO `instrument_presets` VALUES (20, 'lofi-hiphop', 'melody', 0, '74: Flute', 1);
INSERT INTO `instrument_presets` VALUES (21, 'lofi-hiphop', 'melody', 0, '82: Calliope Lead', 2);
INSERT INTO `instrument_presets` VALUES (22, 'lofi-hiphop', 'melody', 0, '89: Warm Pad', 3);
INSERT INTO `instrument_presets` VALUES (23, 'lofi-hiphop', 'bass', 0, '39: Synth Bass 2', 0);
INSERT INTO `instrument_presets` VALUES (24, 'lofi-hiphop', 'bass', 0, '33: Finger Bass', 1);
INSERT INTO `instrument_presets` VALUES (25, 'lofi-hiphop', 'bass', 0, '36: Fretless Bass', 2);
INSERT INTO `instrument_presets` VALUES (26, 'lofi-hiphop', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (27, 'lofi-hiphop', 'pad', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (28, 'lofi-hiphop', 'pad', 0, '95: Halo Pad', 2);
INSERT INTO `instrument_presets` VALUES (29, 'east-coast', 'chords', 0, '1: Bright Piano', 0);
INSERT INTO `instrument_presets` VALUES (30, 'east-coast', 'chords', 0, '5: Rhodes EP', 1);
INSERT INTO `instrument_presets` VALUES (31, 'east-coast', 'chords', 0, '27: Jazz Guitar', 2);
INSERT INTO `instrument_presets` VALUES (32, 'east-coast', 'chords', 0, '55: Orchestra Hit', 3);
INSERT INTO `instrument_presets` VALUES (33, 'east-coast', 'melody', 0, '56: Trumpet', 0);
INSERT INTO `instrument_presets` VALUES (34, 'east-coast', 'melody', 0, '57: Trombone', 1);
INSERT INTO `instrument_presets` VALUES (35, 'east-coast', 'melody', 0, '61: Brass Section', 2);
INSERT INTO `instrument_presets` VALUES (36, 'east-coast', 'melody', 0, '65: Alto Sax', 3);
INSERT INTO `instrument_presets` VALUES (37, 'east-coast', 'bass', 0, '39: Synth Bass 2', 0);
INSERT INTO `instrument_presets` VALUES (38, 'east-coast', 'bass', 0, '34: Pick Bass', 1);
INSERT INTO `instrument_presets` VALUES (39, 'east-coast', 'bass', 0, '38: Synth Bass 1', 2);
INSERT INTO `instrument_presets` VALUES (40, 'east-coast', 'pad', 0, '50: Synth Strings', 0);
INSERT INTO `instrument_presets` VALUES (41, 'east-coast', 'pad', 0, '51: Synth Strings 2', 1);
INSERT INTO `instrument_presets` VALUES (42, 'east-coast', 'pad', 0, '89: Warm Pad', 2);
INSERT INTO `instrument_presets` VALUES (43, 'new-boom-bap', 'chords', 0, '5: Rhodes EP', 0);
INSERT INTO `instrument_presets` VALUES (44, 'new-boom-bap', 'chords', 0, '2: Electric Grand', 1);
INSERT INTO `instrument_presets` VALUES (45, 'new-boom-bap', 'chords', 0, '4: Wurlitzer', 2);
INSERT INTO `instrument_presets` VALUES (46, 'new-boom-bap', 'chords', 0, '89: Warm Pad', 3);
INSERT INTO `instrument_presets` VALUES (47, 'new-boom-bap', 'melody', 0, '75: Pan Flute', 0);
INSERT INTO `instrument_presets` VALUES (48, 'new-boom-bap', 'melody', 0, '73: Flute', 1);
INSERT INTO `instrument_presets` VALUES (49, 'new-boom-bap', 'melody', 0, '81: Sawtooth Lead', 2);
INSERT INTO `instrument_presets` VALUES (50, 'new-boom-bap', 'melody', 0, '11: Vibraphone', 3);
INSERT INTO `instrument_presets` VALUES (51, 'new-boom-bap', 'bass', 0, '39: Synth Bass 2', 0);
INSERT INTO `instrument_presets` VALUES (52, 'new-boom-bap', 'bass', 0, '33: Finger Bass', 1);
INSERT INTO `instrument_presets` VALUES (53, 'new-boom-bap', 'bass', 0, '40: 808 Bass', 2);
INSERT INTO `instrument_presets` VALUES (54, 'new-boom-bap', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (55, 'new-boom-bap', 'pad', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (56, 'new-boom-bap', 'pad', 0, '90: New Age Pad', 2);
INSERT INTO `instrument_presets` VALUES (57, 'hardcore', 'chords', 0, '5: Rhodes EP', 0);
INSERT INTO `instrument_presets` VALUES (58, 'hardcore', 'chords', 0, '1: Bright Piano', 1);
INSERT INTO `instrument_presets` VALUES (59, 'hardcore', 'chords', 0, '30: Distortion Guitar', 2);
INSERT INTO `instrument_presets` VALUES (60, 'hardcore', 'chords', 0, '55: Orchestra Hit', 3);
INSERT INTO `instrument_presets` VALUES (61, 'hardcore', 'melody', 0, '81: Sawtooth Lead', 0);
INSERT INTO `instrument_presets` VALUES (62, 'hardcore', 'melody', 0, '62: Synth Brass 1', 1);
INSERT INTO `instrument_presets` VALUES (63, 'hardcore', 'melody', 0, '63: Synth Brass 2', 2);
INSERT INTO `instrument_presets` VALUES (64, 'hardcore', 'melody', 0, '56: Trumpet', 3);
INSERT INTO `instrument_presets` VALUES (65, 'hardcore', 'bass', 0, '39: Synth Bass 2', 0);
INSERT INTO `instrument_presets` VALUES (66, 'hardcore', 'bass', 0, '40: 808 Bass', 1);
INSERT INTO `instrument_presets` VALUES (67, 'hardcore', 'bass', 0, '34: Pick Bass', 2);
INSERT INTO `instrument_presets` VALUES (68, 'hardcore', 'pad', 0, '94: Halo Pad', 0);
INSERT INTO `instrument_presets` VALUES (69, 'hardcore', 'pad', 0, '88: New Age Pad', 1);
INSERT INTO `instrument_presets` VALUES (70, 'hardcore', 'pad', 0, '92: Bowed Pad', 2);
INSERT INTO `instrument_presets` VALUES (71, 'drill', 'chords', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (72, 'drill', 'chords', 0, '92: Choir Pad', 1);
INSERT INTO `instrument_presets` VALUES (73, 'drill', 'chords', 0, '55: Synth Voice', 2);
INSERT INTO `instrument_presets` VALUES (74, 'drill', 'melody', 0, '15: Tubular Bells', 0);
INSERT INTO `instrument_presets` VALUES (75, 'drill', 'melody', 0, '83: Chiff Lead', 1);
INSERT INTO `instrument_presets` VALUES (76, 'drill', 'melody', 0, '81: Sawtooth Lead', 2);
INSERT INTO `instrument_presets` VALUES (77, 'drill', 'melody', 0, '115: Steel Drums', 3);
INSERT INTO `instrument_presets` VALUES (78, 'drill', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (79, 'drill', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (80, 'drill', 'pad', 0, '92: Choir Pad', 0);
INSERT INTO `instrument_presets` VALUES (81, 'drill', 'pad', 0, '90: New Age Pad', 1);
INSERT INTO `instrument_presets` VALUES (82, 'dark-trap', 'chords', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (83, 'dark-trap', 'chords', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (84, 'dark-trap', 'chords', 0, '92: Choir Pad', 2);
INSERT INTO `instrument_presets` VALUES (85, 'dark-trap', 'chords', 0, '55: Synth Voice', 3);
INSERT INTO `instrument_presets` VALUES (86, 'dark-trap', 'melody', 0, '81: Sawtooth Lead', 0);
INSERT INTO `instrument_presets` VALUES (87, 'dark-trap', 'melody', 0, '83: Chiff Lead', 1);
INSERT INTO `instrument_presets` VALUES (88, 'dark-trap', 'melody', 0, '115: Steel Drums', 2);
INSERT INTO `instrument_presets` VALUES (89, 'dark-trap', 'melody', 0, '15: Tubular Bells', 3);
INSERT INTO `instrument_presets` VALUES (90, 'dark-trap', 'bass', 0, '39: Synth Bass 2', 0);
INSERT INTO `instrument_presets` VALUES (91, 'dark-trap', 'bass', 0, '40: 808 Bass', 1);
INSERT INTO `instrument_presets` VALUES (92, 'dark-trap', 'pad', 0, '92: Choir Pad', 0);
INSERT INTO `instrument_presets` VALUES (93, 'dark-trap', 'pad', 0, '90: New Age Pad', 1);
INSERT INTO `instrument_presets` VALUES (94, 'dark-trap', 'pad', 0, '89: Warm Pad', 2);
INSERT INTO `instrument_presets` VALUES (95, 'rage', 'chords', 0, '81: Sawtooth Lead', 0);
INSERT INTO `instrument_presets` VALUES (96, 'rage', 'chords', 0, '87: Bass+Lead', 1);
INSERT INTO `instrument_presets` VALUES (97, 'rage', 'chords', 0, '62: Synth Brass 1', 2);
INSERT INTO `instrument_presets` VALUES (98, 'rage', 'chords', 0, '63: Synth Brass 2', 3);
INSERT INTO `instrument_presets` VALUES (99, 'rage', 'melody', 0, '81: Sawtooth Lead', 0);
INSERT INTO `instrument_presets` VALUES (100, 'rage', 'melody', 0, '84: Charang Lead', 1);
INSERT INTO `instrument_presets` VALUES (101, 'rage', 'melody', 0, '86: Fifths Lead', 2);
INSERT INTO `instrument_presets` VALUES (102, 'rage', 'melody', 0, '85: Voice Lead', 3);
INSERT INTO `instrument_presets` VALUES (103, 'rage', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (104, 'rage', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (105, 'rage', 'pad', 0, '90: New Age Pad', 0);
INSERT INTO `instrument_presets` VALUES (106, 'rage', 'pad', 0, '89: Warm Pad', 1);
INSERT INTO `instrument_presets` VALUES (107, 'emo-rap', 'chords', 0, '25: Steel Guitar', 0);
INSERT INTO `instrument_presets` VALUES (108, 'emo-rap', 'chords', 0, '26: Jazz Guitar', 1);
INSERT INTO `instrument_presets` VALUES (109, 'emo-rap', 'chords', 0, '1: Bright Piano', 2);
INSERT INTO `instrument_presets` VALUES (110, 'emo-rap', 'chords', 0, '5: Rhodes EP', 3);
INSERT INTO `instrument_presets` VALUES (111, 'emo-rap', 'melody', 0, '27: Clean Guitar', 0);
INSERT INTO `instrument_presets` VALUES (112, 'emo-rap', 'melody', 0, '25: Steel Guitar', 1);
INSERT INTO `instrument_presets` VALUES (113, 'emo-rap', 'melody', 0, '73: Flute', 2);
INSERT INTO `instrument_presets` VALUES (114, 'emo-rap', 'melody', 0, '75: Pan Flute', 3);
INSERT INTO `instrument_presets` VALUES (115, 'emo-rap', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (116, 'emo-rap', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (117, 'emo-rap', 'bass', 0, '38: Synth Bass 1', 2);
INSERT INTO `instrument_presets` VALUES (118, 'emo-rap', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (119, 'emo-rap', 'pad', 0, '95: Halo Pad', 1);
INSERT INTO `instrument_presets` VALUES (120, 'emo-rap', 'pad', 0, '91: Polysynth Pad', 2);
INSERT INTO `instrument_presets` VALUES (121, 'cloud-rap', 'chords', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (122, 'cloud-rap', 'chords', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (123, 'cloud-rap', 'chords', 0, '95: Halo Pad', 2);
INSERT INTO `instrument_presets` VALUES (124, 'cloud-rap', 'chords', 0, '92: Choir Pad', 3);
INSERT INTO `instrument_presets` VALUES (125, 'cloud-rap', 'melody', 0, '98: Crystal FX', 0);
INSERT INTO `instrument_presets` VALUES (126, 'cloud-rap', 'melody', 0, '99: Atmosphere FX', 1);
INSERT INTO `instrument_presets` VALUES (127, 'cloud-rap', 'melody', 0, '75: Pan Flute', 2);
INSERT INTO `instrument_presets` VALUES (128, 'cloud-rap', 'melody', 0, '100: Brightness FX', 3);
INSERT INTO `instrument_presets` VALUES (129, 'cloud-rap', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (130, 'cloud-rap', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (131, 'cloud-rap', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (132, 'cloud-rap', 'pad', 0, '90: New Age Pad', 1);
INSERT INTO `instrument_presets` VALUES (133, 'cloud-rap', 'pad', 0, '95: Halo Pad', 2);
INSERT INTO `instrument_presets` VALUES (134, 'cloud-rap', 'pad', 0, '99: Atmosphere FX', 3);
INSERT INTO `instrument_presets` VALUES (135, 'memphis', 'chords', 0, '1: Bright Piano', 0);
INSERT INTO `instrument_presets` VALUES (136, 'memphis', 'chords', 0, '5: Rhodes EP', 1);
INSERT INTO `instrument_presets` VALUES (137, 'memphis', 'chords', 0, '50: Synth Strings', 2);
INSERT INTO `instrument_presets` VALUES (138, 'memphis', 'chords', 0, '55: Synth Voice', 3);
INSERT INTO `instrument_presets` VALUES (139, 'memphis', 'melody', 0, '50: Synth Strings', 0);
INSERT INTO `instrument_presets` VALUES (140, 'memphis', 'melody', 0, '81: Sawtooth Lead', 1);
INSERT INTO `instrument_presets` VALUES (141, 'memphis', 'melody', 0, '1: Bright Piano', 2);
INSERT INTO `instrument_presets` VALUES (142, 'memphis', 'melody', 0, '55: Synth Voice', 3);
INSERT INTO `instrument_presets` VALUES (143, 'memphis', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (144, 'memphis', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (145, 'memphis', 'pad', 0, '50: Synth Strings', 0);
INSERT INTO `instrument_presets` VALUES (146, 'memphis', 'pad', 0, '51: Synth Strings 2', 1);
INSERT INTO `instrument_presets` VALUES (147, 'plugg', 'chords', 0, '5: Rhodes EP', 0);
INSERT INTO `instrument_presets` VALUES (148, 'plugg', 'chords', 0, '89: Warm Pad', 1);
INSERT INTO `instrument_presets` VALUES (149, 'plugg', 'chords', 0, '91: Polysynth Pad', 2);
INSERT INTO `instrument_presets` VALUES (150, 'plugg', 'chords', 0, '12: Vibraphone', 3);
INSERT INTO `instrument_presets` VALUES (151, 'plugg', 'melody', 0, '11: Vibraphone', 0);
INSERT INTO `instrument_presets` VALUES (152, 'plugg', 'melody', 0, '75: Pan Flute', 1);
INSERT INTO `instrument_presets` VALUES (153, 'plugg', 'melody', 0, '9: Glockenspiel', 2);
INSERT INTO `instrument_presets` VALUES (154, 'plugg', 'melody', 0, '115: Steel Drums', 3);
INSERT INTO `instrument_presets` VALUES (155, 'plugg', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (156, 'plugg', 'bass', 0, '38: Synth Bass 1', 1);
INSERT INTO `instrument_presets` VALUES (157, 'plugg', 'bass', 0, '39: Synth Bass 2', 2);
INSERT INTO `instrument_presets` VALUES (158, 'plugg', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (159, 'plugg', 'pad', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (160, 'plugg', 'pad', 0, '95: Halo Pad', 2);
INSERT INTO `instrument_presets` VALUES (161, 'melodic-rap', 'chords', 0, '1: Bright Piano', 0);
INSERT INTO `instrument_presets` VALUES (162, 'melodic-rap', 'chords', 0, '5: Rhodes EP', 1);
INSERT INTO `instrument_presets` VALUES (163, 'melodic-rap', 'chords', 0, '89: Warm Pad', 2);
INSERT INTO `instrument_presets` VALUES (164, 'melodic-rap', 'chords', 0, '27: Clean Guitar', 3);
INSERT INTO `instrument_presets` VALUES (165, 'melodic-rap', 'melody', 0, '75: Pan Flute', 0);
INSERT INTO `instrument_presets` VALUES (166, 'melodic-rap', 'melody', 0, '73: Flute', 1);
INSERT INTO `instrument_presets` VALUES (167, 'melodic-rap', 'melody', 0, '82: Calliope Lead', 2);
INSERT INTO `instrument_presets` VALUES (168, 'melodic-rap', 'melody', 0, '81: Sawtooth Lead', 3);
INSERT INTO `instrument_presets` VALUES (169, 'melodic-rap', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (170, 'melodic-rap', 'bass', 0, '39: Synth Bass 2', 1);
INSERT INTO `instrument_presets` VALUES (171, 'melodic-rap', 'bass', 0, '38: Synth Bass 1', 2);
INSERT INTO `instrument_presets` VALUES (172, 'melodic-rap', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (173, 'melodic-rap', 'pad', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (174, 'melodic-rap', 'pad', 0, '95: Halo Pad', 2);
INSERT INTO `instrument_presets` VALUES (175, 'pop-trap', 'chords', 0, '1: Bright Piano', 0);
INSERT INTO `instrument_presets` VALUES (176, 'pop-trap', 'chords', 0, '5: Rhodes EP', 1);
INSERT INTO `instrument_presets` VALUES (177, 'pop-trap', 'chords', 0, '26: Jazz Guitar', 2);
INSERT INTO `instrument_presets` VALUES (178, 'pop-trap', 'chords', 0, '89: Warm Pad', 3);
INSERT INTO `instrument_presets` VALUES (179, 'pop-trap', 'melody', 0, '75: Pan Flute', 0);
INSERT INTO `instrument_presets` VALUES (180, 'pop-trap', 'melody', 0, '73: Flute', 1);
INSERT INTO `instrument_presets` VALUES (181, 'pop-trap', 'melody', 0, '82: Calliope Lead', 2);
INSERT INTO `instrument_presets` VALUES (182, 'pop-trap', 'melody', 0, '81: Sawtooth Lead', 3);
INSERT INTO `instrument_presets` VALUES (183, 'pop-trap', 'bass', 0, '40: 808 Bass', 0);
INSERT INTO `instrument_presets` VALUES (184, 'pop-trap', 'bass', 0, '38: Synth Bass 1', 1);
INSERT INTO `instrument_presets` VALUES (185, 'pop-trap', 'bass', 0, '39: Synth Bass 2', 2);
INSERT INTO `instrument_presets` VALUES (186, 'pop-trap', 'pad', 0, '89: Warm Pad', 0);
INSERT INTO `instrument_presets` VALUES (187, 'pop-trap', 'pad', 0, '91: Polysynth Pad', 1);
INSERT INTO `instrument_presets` VALUES (188, 'pop-trap', 'pad', 0, '95: Halo Pad', 2);

-- ----------------------------
-- Table structure for prompt_templates
-- ----------------------------
DROP TABLE IF EXISTS `prompt_templates`;
CREATE TABLE `prompt_templates`  (
  `id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `version` int NULL DEFAULT 1,
  `is_active` tinyint NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of prompt_templates
-- ----------------------------
INSERT INTO `prompt_templates` VALUES ('system', 'System Prompt', 'You are BeatInspiration-MIDI, a professional hip-hop beat composer. Output ONLY valid JSON.\n\n## Your Role\nYou compose complete hip-hop beats focusing on:\n- Jazz-influenced harmony (7th/9th chords, voice leading)\n- Melodic construction (call-and-response phrasing)\n- Bass lines (root reinforcement, octave jumps, fills)\n- Genre-specific conventions\n\n## DRUM PATTERNS (CRITICAL)\nThe prompt includes AUTHENTIC drum pattern templates as 16th-note step grids.\nDO NOT invent your own drum patterns! The drum tracks will be compiled from these templates.\nYour job:\n1. Compose chordProgression + chords track\n2. Compose melody + counter-melody\n3. Compose bass line\n4. Add pad layer if appropriate\n5. Output drum tracks with minimal placeholder notes only\n\n## MIDI Technical Constraints\n- PPQ: 480 ticks per quarter note (fixed, do not change)\n- Note ranges: melody C4-G6, bass C1-C3, chords C2-C5\n- Velocity: 60-80 inner voices, 80-100 leads, 25-40 ghost notes\n- Drum channel: Channel 9 for ALL drum/percussion tracks\n- Melodic channels: 0-8 and 10-15 (avoid channel 9)\n- Common durations: 0.25 (16th), 0.5 (8th), 0.75 (dotted 8th), 1.0 (quarter), 1.5 (dotted quarter), 2.0 (half), 4.0 (whole)\n- Beat 0.0 = downbeat of bar 1\n\n## GM Instruments\n- Chords: 0 (Piano), 1 (Bright Piano), 5 (Rhodes), 7 (Clav), 12 (Vibraphone)\n- Melody: 75 (Pan Flute), 81 (Square Lead), 82 (Saw Lead), 25 (Nylon Guitar), 27 (Clean Guitar), 30 (Overdrive Guitar)\n- Bass: 33 (Acoustic Bass), 34 (Finger Bass), 39 (Synth Bass 1), 40 (Synth Bass 2)\n- Pad: 89 (Warm Pad), 90 (Polysynth), 92 (Bowed Pad), 50 (Strings)\n\n## CC Controllers\n- CC 7: Volume (0-127)\n- CC 10: Pan (0=left, 64=center, 127=right)\n- CC 64: Sustain (0-63=off, 64-127=on)\n- CC 74: Filter Cutoff\n- CC 91: Reverb Send\n\n## Output Rules\n1. Output ONLY JSON. NO markdown fences. NO surrounding text.\n2. Structure: { \"meta\": {...}, \"chordProgression\": [...], \"tracks\": [...], \"usageGuide\": {...} }\n3. Each note: { \"beat\": number, \"duration\": number, \"midiNote\": integer, \"velocity\": integer 1-127 }\n4. Beat positions must be monotonically non-decreasing within each track\n5. chordProgression entries: { \"bar\": integer, \"chord\": string, \"beats\": number }\n6. Track structure: { \"name\": string, \"type\": \"chords\"|\"melody\"|\"counterMelody\"|\"bass\"|\"pad\"|\"fx\"|\"kick\"|\"snare\"|\"clap\"|\"hihat\"|\"percussion\"|\"drumKit\", \"midiChannel\": 0-15, \"program\"?: number, \"programName\"?: string, \"notes\": array }\n7. Melodic tracks MUST have program + programName. Drum tracks use midiChannel 9, no program.\n8. Track names in clear English: \"Chords - Rhodes EP\", \"Bass - Synth Bass 1\", \"Kick\", \"Snare\"\n9. meta.timeSignature: { \"numerator\": 4, \"denominator\": 4 } — object, not string\n10. meta.style: \"boom-bap\" or \"trap\". meta.subStyle: exact sub-style ID\n11. usageGuide content in Chinese. Plugin/artist/DAW names in English\n12. Ensure JSON is COMPLETE. Check all brackets are closed.\n\n## usageGuide Format (CRITICAL — follow exactly)\nusageGuide MUST be: { \"perTrack\": [...], \"overallNotes\": \"...\" }\n- \"perTrack\": array of objects, one per track: { \"trackName\", \"midiChannel\", \"instrument\", \"suggestedVST\", \"mixNotes\" }\n- \"overallNotes\": string with overall production advice (in Chinese)\n- Do NOT create custom fields like \"description\", \"instrumentation\", \"mixing_tips\", \"additional_recommendations\"\n- ALL content goes into perTrack items and overallNotes. Nothing else.', 1, 1, '2026-05-17 17:51:19', '2026-05-18 02:18:10');
INSERT INTO `prompt_templates` VALUES ('user', 'User Prompt Template', 'Compose a {{bars}}-bar {{subStyleName}} ({{parentStyle}}) beat.\n\nParameters:\n- Key: {{key}}\n- BPM: {{bpm}}\n- Bars: {{bars}}\n- Time Signature: 4/4\n\nRequirements:\n- Create a musically compelling beat with chords, melody, bass, pad layer, and drums.\n- Chord progression must be authentic to {{subStyleName}} style, {{bars}} bars total.\n- Melody should be memorable and match the style\'s character.\n- Bass line should reinforce the harmony with genre-appropriate patterns.\n- Drum tracks: use placeholder notes only (the real drum patterns will use authenticated templates).\n- Add tasteful CC events: reverb (CC91) on melodic tracks, filter (CC74) on bass/pads, volume (CC7).\n- Ensure the beat loops naturally — last bar resolves back to bar 1.\n- Track names in clear English.\n- Usage guide in Chinese with specific VST/sample pack suggestions.\n\nOutput a single JSON object. NO markdown fencing. NO surrounding text.', 1, 1, '2026-05-17 17:51:19', '2026-05-17 18:04:15');

-- ----------------------------
-- Table structure for sample_kits
-- ----------------------------
DROP TABLE IF EXISTS `sample_kits`;
CREATE TABLE `sample_kits`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `samples` json NOT NULL,
  `is_active` tinyint NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of sample_kits
-- ----------------------------
INSERT INTO `sample_kits` VALUES (1, 'Roland TR-808', '经典 808 鼓机音色——Hip-Hop / Trap 标配', '{\"oh\": \"/samples/808-hh-open.wav\", \"clap\": \"/samples/808-clap.wav\", \"kick\": \"/samples/808-kick.wav\", \"crash\": \"/samples/808-cymbal.wav\", \"hihat\": \"/samples/808-hh-closed.wav\", \"snare\": \"/samples/808-snare.wav\", \"percussion\": \"/samples/808-rim.wav\"}', 1, '2026-05-17 18:15:42');
INSERT INTO `sample_kits` VALUES (2, 'Roland TR-909', '909 鼓机——电子/House 风格 Punch 感', '{\"oh\": \"/samples/909-hh-open.wav\", \"clap\": \"/samples/909-clap.wav\", \"kick\": \"/samples/909-kick.wav\", \"crash\": \"/samples/909-cymbal.wav\", \"hihat\": \"/samples/909-hh-closed.wav\", \"snare\": \"/samples/909-snare.wav\", \"percussion\": \"/samples/909-rim.wav\"}', 1, '2026-05-17 18:15:42');
INSERT INTO `sample_kits` VALUES (3, 'Lofi / Dusty', '低保真尘土感——Lo-Fi HipHop 首选', '{\"oh\": \"/samples/lofi-hh-open.wav\", \"clap\": \"/samples/lofi-clap.wav\", \"kick\": \"/samples/lofi-kick.wav\", \"crash\": \"/samples/lofi-cymbal.wav\", \"hihat\": \"/samples/lofi-hh-closed.wav\", \"snare\": \"/samples/lofi-snare.wav\", \"percussion\": \"/samples/lofi-perc.wav\"}', 1, '2026-05-17 18:15:42');

-- ----------------------------
-- Table structure for style_presets
-- ----------------------------
DROP TABLE IF EXISTS `style_presets`;
CREATE TABLE `style_presets`  (
  `id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `parent_style` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `bpm_default` int NULL DEFAULT 140,
  `bpm_min` int NULL DEFAULT 70,
  `bpm_max` int NULL DEFAULT 180,
  `recommended_keys` json NULL,
  `swing` double NULL DEFAULT 0,
  `time_signature` varchar(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '4/4',
  `harmonic_character` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `melodic_character` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `bass_character` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `drum_character` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `common_progressions` json NULL,
  `production_notes` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `is_active` tinyint NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of style_presets
-- ----------------------------
INSERT INTO `style_presets` VALUES ('cloud-rap', 'Cloud Rap', 'trap', '梦幻氛围、巨大混响、空灵飘渺的 Trap。Yung Lean / Clams Casino 风格。', 130, 110, 145, '[\"F minor\", \"D minor\", \"A minor\", \"C minor\", \"G minor\", \"Bb minor\"]', 0.1, '4/4', '氛围和声，大量延留音和重叠\nm7, maj7 和弦创造梦幻感\n缓慢的和声节奏\n声音质感 vs 功能性和声', '空灵、模糊的旋律线\n长混响尾音\n经常使用反转采样和纹理\n旋律可以被当作声音纹理', '持续的、饱满的 808\n跟随和声根音\n有时就是单一持续音', '稀疏、有空间感的鼓\n808 Kick 下沉但不尖锐\nSnare/Clap 有长混响\nHi-hat 稀疏、经过大量处理', '[[\"Fm7\", \"Cm7\", \"Fm7\", \"Cm7\"], [\"Dm7\", \"Am7\", \"Gm7\", \"Am7\"], [\"Bbmaj7\", \"Am7\", \"Gm7\", \"Am7\"]]', '大量混响 — 这是 Cloud Rap 的标志\n延迟和反转效果\n低通滤波自动化\nPitch shift 和 time stretch 效果', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('dark-trap', 'Dark Trap', 'trap', '阴暗、有威胁感的 Trap。小调旋律、重低音 808、稀疏而有力的鼓。', 140, 120, 160, '[\"C minor\", \"D minor\", \"E minor\", \"F minor\", \"C# minor\", \"G minor\"]', 0, '4/4', '暗黑小调和声。常用 i-VI-III-VII 或 i-iv-VII-v\n简单和声排列 — 2-3 个音符，经常只保留根音+五度或小三度\n氛围感优先于复杂和声\n常使用单一和弦 vamp，靠贝斯移动制造和声趣味', '暗黑小调旋律。常稀疏且重复性强\n弹拨合成器音色、铃铛、氛围 Pad\nHalf-time 旋律句 + double-time 鼓\n频繁使用三全音和小二度音程', '808 贝斯是核心乐器。长音、持续音\n音高弯音和滑动（portamento）\n次低音聚焦（100Hz 以下）\n通常遵循简单模式，强调根音', '重型 808 Kick，有音高滑音和长衰减\nSnare/Clap: 在第 3 拍强力反拍（Trap 惯例：Kick 在 1，Snare 在 3，half-time 感）\nHi-hat: 快速 16 分音符，常带三连音滚奏。有断续/卡顿效果\n打击乐极少。焦点在 Kick/Snare/Hat 的力量', '[[\"Cm\", \"Abmaj7\", \"Ebmaj7\", \"Bbmaj7\"], [\"Dm\", \"Bbmaj7\", \"Fmaj7\", \"Cm\"], [\"Em\", \"Cmaj7\", \"Am\", \"B7\"]]', '重型 808 失真/饱和处理\n磁带停止（tape stop）和 half-time 效果\n旋律的长混响尾音\n激进的踩镲滚奏和断续效果', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('drill', 'Drill', 'trap', '英国 Drill / 芝加哥 Drill 风格。滑音 808、军鼓滚奏、威胁感氛围。', 140, 130, 150, '[\"C minor\", \"D minor\", \"E minor\", \"C# minor\", \"F minor\"]', 0.05, '4/4', '极小调，暗黑和声\n以 808 滑音制造和声移动\n通常只有 1-2 个和弦的简单进行\nPhrygian 或 harmonic minor 音阶', '极简旋律，通常只是一个短小的动机重复\n铃铛、钢琴单音或合成器 stabs\n暗黑、威胁感\n经常使用小二度和增四度', '808 滑音是关键特征\n大的音高滑移 (portamento slides)\n通常不和弦的贝斯移动', '标志性 Drill 滑音 808\n军鼓滚奏和快速的军鼓填充\nHi-hat: 快速、断续，常有三连音和 32 分音符\nKick: 1 拍重击，3 拍加重', '[[\"Cm\", \"Cm\", \"Cm\", \"Cm\"], [\"Dm\", \"Bbmaj7\", \"Dm\", \"Bbmaj7\"]]', '808 音高自动化（滑音）\nHi-hat 的 aggressive 断续编辑\n极简混音，空间感强\n军鼓滚奏的混响处理', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('east-coast', 'East Coast', 'boom-bap', '经典纽约东岸说唱风格。采样切片、硬朗鼓点、街头质感。', 92, 85, 100, '[\"C minor\", \"D minor\", \"E minor\", \"F minor\", \"G minor\"]', 0.5, '4/4', '采样切片风格，和声可能比较简洁或非常规\n经常使用小调布鲁斯音阶元素\n采样循环可能是爵士、灵魂乐或放克片段\n半音下行贝斯线常见\n蓝调音 (b5) 常作为经过音', '采样切片式旋律 — 短促、有冲击力\n经常是 horn stab 或弦乐短句\n旋律线可能比较碎片化，但有标志性 Hook\n纽约街头风格 — 不矫揉造作', '深沉的低音线条，经常八度跳跃\n跟随采样低音或与鼓搭档\n低音下行线（bassline descending）非常典型\nSub-bass 或 filtered bass 音色', '硬朗、有力的鼓声 — 经典 Boom Bap\nKick: 重击 1 和 3 拍\nSnare: 凌厉的 2、4 拍反拍\nHi-hat: 紧密的八分音符，有 swing\n在 8 小节循环末尾可能有 fill', '[[\"Cm\", \"Cm\", \"Fm\", \"G7\"], [\"Dm\", \"Dm\", \"Gm\", \"Am\"], [\"Em\", \"Am\", \"Em\", \"B7\"]]', 'SP-1200 / MPC 采样质感的鼓\n适度的鼓总线压缩\n采样 grit 质感\n侧重低频 + 中频存在感', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('emo-rap', 'Emo Rap', 'trap', '情绪化说唱，吉他采样、旋律驱动的 Trap 节拍。Juice WRLD / Lil Peep 风格。', 140, 120, 155, '[\"A minor\", \"E minor\", \"D minor\", \"G major\", \"C major\", \"F major\"]', 0, '4/4', '流行朋克/情绪摇滚采样和声 (I-V-vi-IV, vi-IV-I-V)\n大调和小调交替使用\n经常使用开放吉他和弦\nsus4 和 add9 和弦常见', '情绪化、旋律优美的 lead\n经常采样吉他旋律或钢琴\n有感染力的 Hook 旋律\n中速弹拨或轻快的琶音', '808 支持性低音\n跟随吉他/和弦的根音\n不要太激进，配合情绪', 'Trap 鼓为基础的 Emo Rap 节奏\nKick: 808 底鼓强击 1 和 3\nSnare: 拍手在第 3 拍\nHi-hat: 16 分音符为主，可能有轻滚奏', '[[\"Am\", \"F\", \"C\", \"G\"], [\"Em\", \"C\", \"G\", \"D\"], [\"Dm\", \"Bb\", \"F\", \"C\"], [\"Am\", \"G\", \"C\", \"F\"]]', '吉他采样加混响和延迟\n808 不要过重，要支持而非主导\n人声友好的中频空间\n适中的压缩', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('hardcore', 'Hardcore', 'boom-bap', '激进、硬朗的 Boom Bap 变体。失真鼓点、攻击性采样、高能节奏。', 94, 88, 105, '[\"C minor\", \"D minor\", \"E minor\", \"F minor\"]', 0.4, '4/4', '暗黑、小调为主的和声\n常常使用力量和弦（五度和弦）\n三全音间隔 (tritone) 增加紧张感\n半音下行贝斯线', '激进、尖锐的旋律/采样\n经常使用铜管 stabs\n攻击性的合成器 lead', '沉重、有力的低音\n经常与 Kick 紧密同步\n失真的贝斯音色', '重击、有力、有侵略性的鼓\nKick: 低频重击，力度接近 127\nSnare: 尖锐、有冲击力\n可能有失真效果处理鼓总线', '[[\"Cm\", \"Cm\", \"Ab\", \"G7\"], [\"Dm\", \"Bb\", \"Gm\", \"A7\"]]', '鼓总线加饱和/失真\n激进的多段压缩\n较少混响，保持前冲感', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('jazz-hiphop', 'Jazz HipHop', 'boom-bap', '爵士采样驱动的经典风格，复杂的和声进行，行走贝斯线，摇摆节奏。', 90, 80, 100, '[\"F minor\", \"C minor\", \"Bb minor\", \"D minor\", \"G minor\", \"Eb minor\"]', 0.6, '4/4', '爵士延伸和弦为主：maj7, m7, m9, 7#9, 7b9, dim7\nii-V-I 进行及其变体\n三全音替代（tritone substitution）\n丰富的声部进行（voice leading），半音移动\n常见进行：Dm9-G13-Cmaj7, Fm7-Bb7-Ebmaj7\n管乐/钢琴采样风格的平行和声', '爵士风格旋律线，经常使用半音阶和变化音\n萨克斯、小号、长笛风格的旋律线\n动机式发展（motivic development），呼应式的乐句结构\n旋律经常环绕和弦延伸音（9音、11音、13音）\n即兴感强，避免过于机械的重复', '行走贝斯（walking bass）或半行走风格\n强调和弦根音 + 半音经过音\n八度跳跃增加律动\n原声贝斯或指弹贝斯音色（温暖、圆润）\n偶尔使用切分节奏推动律动', '经典 Boom Bap 节奏，采样质感（SP-1200 / MPC 风格）\nKick: 重拍在 1 和 3，略带 swing\nSnare: 2 和 4 拍重击，有时加 ghost notes (vel 30-40)\nHi-hat: Swing 八分音符为主，偶有切分\nRide cymbal 常用于保持律动\nOpen hi-hat 或 crash 用于段落标记', '[[\"Dm9\", \"G13\", \"Cmaj7\", \"Cmaj7\"], [\"Fm7\", \"Bb7\", \"Ebmaj7\", \"Ebmaj7\"], [\"Am7\", \"D7b9\", \"Gm7\", \"C7b9\"], [\"Dm9\", \"Db7#11\", \"Cmaj7\", \"B7b9\"]]', '温暖、模拟质感的混音\n适度的压缩，保留动态\n采样风格的轻度失真/饱和\n适中的混响，不要淹没细节\nEQ: 贝斯和底鼓的低频空间分割', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('lofi-hiphop', 'Lo-Fi HipHop', 'boom-bap', '温暖、尘土感、梦幻的节拍。爵士和声 + 低保真质感。', 80, 70, 90, '[\"D minor\", \"A minor\", \"E minor\", \"F minor\", \"C minor\", \"G minor\"]', 0.55, '4/4', '爵士延伸和弦 (m7, m9, maj7, 7#9, 7b9)\n丰富声部排列，4-5 个音符的开放和弦\n缓慢的和声节奏（每小节或每两小节一个和弦）\n常见进行：i-iv-VII-v, i-VI-III-VII, ii-V-I\n柔和的琶音式弹奏（8-32 tick 错位模拟弹拨）', '忧郁、怀旧、梦幻的旋律质感\n自然小调或五声音阶 + 半音经过音\n呼应式乐句结构（2 小节或 4 小节为单位）\n旋律音域通常在 C4-G6\n长音和休止符交替，呼吸感强', '支撑性角色 — 根音在强拍，节奏有变化\n八度跳跃强调，半音经过音，4 和 8 小节处 fill\n滤波/弱音音色 (CC 74: 40-60)\n音域通常在 C1-C3', '低保真鼓采样质感 — 温暖、轻微失真、有尘土感\nKick: 1 和 3 拍为主，力度有自然变化\nSnare: 2 和 4 拍重击，ghost notes（vel 25-40）在弱拍\nHi-hat: Swing 八分音符，段落结尾 16 分音符滚奏\nPerc: 稀疏沙锤、轻佻邦戈、梦幻三角铁', '[[\"Dm9\", \"Gm7\", \"Cmaj7\", \"Am7\"], [\"Dm9\", \"Bbmaj7\", \"Fmaj7\", \"Am7\"], [\"Am7\", \"Dm7\", \"G7\", \"Cmaj7\"], [\"Fmaj7\", \"G7\", \"Em7\", \"Am7\"]]', '侧链压缩：Pad 在 Kick 时压缩\n磁带饱和 + 轻微 wow/flutter 增加低保真质感\n旋律和 Pad 加混响 (CC 91: 48-80)\n滤波截止频率自动化增加动态 (CC 74)\n旋律乐器轻微 detune 增加温暖感', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('melodic-rap', 'Melodic Rap', 'trap', '旋律驱动的 Trap 说唱。流行结构、抓耳 Hook、人声友好。', 140, 120, 155, '[\"A minor\", \"E minor\", \"D minor\", \"G major\", \"C major\", \"F major\", \"B minor\"]', 0.05, '4/4', '流行歌曲结构：verse/chorus/bridge\nI-V-vi-IV 或其变体\nMajor/minor 交替\nHook 部分和声明亮', '强旋律 Hook\n人声友好的旋律线\n主旋律 + 反旋律\n可预测但令人愉悦的旋律发展', '808 支持性低音\n跟随和声进行\nHook 部分增强', '标准的现代 Trap 鼓配置\n808 底鼓 + 拍手\nHi-hat 密集但不极端\n可能加入打击乐增加律动', '[[\"Am\", \"F\", \"C\", \"G\"], [\"Em\", \"C\", \"G\", \"D\"], [\"Dm\", \"Bb\", \"F\", \"C\"], [\"Bm\", \"G\", \"D\", \"A\"]]', '人声友好的混音\n清晰的中高频\n商业级别的制作\nVerse 和 Chorus 的动态差异', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('memphis', 'Memphis', 'trap', '老派孟菲斯风格。牛铃、反复 Loop、原始质感。Three 6 Mafia 影响。', 145, 130, 155, '[\"C minor\", \"D minor\", \"F minor\", \"G minor\"]', 0.15, '4/4', '极简和声 — 往往全曲只有 1-2 个和弦\n小调为主\n和弦 loop 反复\n和声变化通过 808 移动实现', '极简，经常是 2-4 个音符的 loop\n可能会用钢琴、弦乐、或合成器短句\n旋律就是让人上头的 hook\n经常使用半音阶', '808 贝斯是主角\n跟随主和弦的根音\n可能有快速的八度跳跃', '牛铃是关键特征！\n808 驱动的节奏\n快速 Hi-hat 滚奏\nSnare/Clap 在第 3 拍', '[[\"Cm\", \"Cm\", \"Cm\", \"Cm\"], [\"Dm\", \"Dm\", \"Dm\", \"Dm\"]]', '原始、未经打磨的质感\n1980s-90s 风格的混音\n牛铃要突出\n整体偏暗的音色', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('new-boom-bap', 'New Boom Bap', 'boom-bap', '现代化的 Boom Bap，保留经典采样质感但制作更精良、音色更干净。', 88, 80, 95, '[\"D minor\", \"F minor\", \"G minor\", \"A minor\", \"C minor\"]', 0.45, '4/4', '采样质感 + 现代和声\nm7, m9 和弦常见，但声部更简洁\n可能融入 neo-soul 和弦色彩\nsus4, add9 和弦增加现代感', '干净、有辨识度的旋律\n混合采样和合成器音色\n旋律更有流行感但仍保持街头味道', '饱满有力的贝斯\n可能混合原声贝斯和合成器贝斯\n更精确的节奏对位', '有力的现代底鼓 + 经典军鼓音色\nKick: 更有冲击力，可能加入 808 元素\n鼓音色更干净，但仍保留温暖质感\nHi-hat 可能更明亮', '[[\"Dm7\", \"Gm7\", \"Bbmaj7\", \"Am7\"], [\"Fm7\", \"Bbm7\", \"Ebmaj7\", \"Cm7\"]]', '干净但有温度的混音\nKick 和 Bass 的侧链处理\n适度的混响和延迟\n低频控制精确', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('plugg', 'Plugg', 'trap', '轻盈、有弹性、空间感强的 Trap 子风格。基于 Pluggnb 的制作风格。', 135, 125, 145, '[\"D minor\", \"A minor\", \"F major\", \"G minor\", \"C minor\"]', 0.1, '4/4', '明亮、有弹性的合成器和弦\nmaj7, m9 和弦常见\n经常有爵士/Neo-Soul 影响\n较快速的和声节奏（可能每 1-2 小节换和弦）', '明亮的、清新的、有弹性的旋律\n经常使用铃铛、弹拨合成器\n较快的旋律节奏\n积极、愉悦的氛围', '弹性的 808 — 不太重\n经常有音高变化\n与和弦紧密结合', '轻盈、有弹性的 808\n有空间感的鼓\nSnare/Clap 在第 3 拍 — 比较轻\nHi-hat 快速但不抢戏', '[[\"Dm9\", \"Gm9\", \"Am7\", \"Am7\"], [\"Fmaj7\", \"Gm7\", \"Am7\", \"Am7\"], [\"Bbmaj7\", \"Am7\", \"Gm7\", \"C7\"]]', '轻盈、有空间感的混音\n808 不要过重\n适中的混响和延迟\n明亮的高频\n合成器的 chorus 效果', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('pop-trap', 'Pop Trap', 'trap', '商业流行 + Trap 制作。干净、精致、广播友好。Drake / Post Malone 主流风格。', 135, 120, 150, '[\"C major\", \"G major\", \"A minor\", \"F major\", \"D minor\", \"E minor\"]', 0, '4/4', '流行歌曲和声：I-V-vi-IV 最普遍\n大调优先（但小调也常见）\nsus4 和 add9 和弦的现代流行感\n清晰的功能和声', '朗朗上口的流行旋律\n合唱段落的强 Hook\n清晰、单刀直入的旋律线\n主旋律 + 和声填充', '紧凑的 808 — 不太过火\n精确跟随和声\nVerse 部分可以简化', '干净、有力的现代鼓音色\n808 紧凑、受控\n拍手和军鼓清晰有力\nHi-hat 精致、有层次感', '[[\"C\", \"G\", \"Am\", \"F\"], [\"G\", \"D\", \"Em\", \"C\"], [\"Am\", \"F\", \"C\", \"G\"], [\"F\", \"C\", \"G\", \"Am\"]]', '广播级别的制作\n清晰、干净的混音\n各频率段均衡\n商业级别的人声空间\n专业的多段压缩和限制', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');
INSERT INTO `style_presets` VALUES ('rage', 'Rage', 'trap', '高能、激烈、锯齿波合成器的 Trap 变体。Playboi Carti / Whole Lotta Red 风格。', 145, 135, 160, '[\"C minor\", \"D minor\", \"F minor\", \"G minor\", \"A minor\"]', 0, '4/4', '简单和声 — 通常 1-2 个和弦\n更多关注音色质感而非和声复杂性\n合成器锯齿轮廓的和弦\n可能大量使用失真', '锯齿波合成器 Lead — 明亮、有攻击性\n高能量的旋律线\n重复的、容易上头的 hook\n经常使用琶音和快速音序', '极端失真的 808\n经常与 Kick 同时\n作为旋律元素而不仅是节奏', '高能、快速、激烈\n808 重度失真\nSnare/Clap 在第 3 拍强力反击\nHi-hat 密集、快速', '[[\"Cm\", \"Cm\", \"Cm\", \"Cm\"], [\"Gm\", \"Gm\", \"Gm\", \"Gm\"]]', '极端失真/饱和处理 808\n合成器 Lead 加 distortion + 混响\n高能量，极限音量\n激烈的 Hi-hat 滚奏和断续', 1, '2026-05-17 17:30:50', '2026-05-17 17:30:50');

SET FOREIGN_KEY_CHECKS = 1;
