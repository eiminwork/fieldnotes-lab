#include "knowledge/causal_graph.hpp"
#include "knowledge/documentation_parser.hpp"
#include <gtest/gtest.h>
#include <iostream>

using namespace neaigon;

// Sample --help output for ls
static const std::string LS_HELP = R"(Usage: ls [OPTION]... [FILE]...
List information about the FILEs (the current directory by default).
Sort entries alphabetically if none of -cftuvSUX nor --sort is specified.

Mandatory arguments to long options are mandatory for short options too.
  -a, --all                  do not ignore entries starting with .
  -A, --almost-all           do not list implied . and ..
  -l                         use a long listing format
  -h, --human-readable       with -l and -s, print sizes like 1K 234M 2G
  -S                         sort by file size, largest first
  -t                         sort by time, newest first
  -r, --reverse              reverse order while sorting
  -d, --directory            list directories themselves, not their contents
  -1                         list one file per line
  --help     display this help and exit
)";

TEST(DocumentationParserTest, ParseHelpLs) {
  DocumentationParser parser;
  auto doc = parser.parse_help("ls", LS_HELP);

  EXPECT_EQ(doc.command, "ls");
  EXPECT_GT(doc.options.size(), 0);

  // Debug: print what was parsed
  for (const auto &opt : doc.options) {
    std::cerr << "  opt: short=" << opt.short_opt << " long=" << opt.long_opt
              << " arg=" << opt.arg_name << " has_arg=" << opt.has_arg
              << std::endl;
  }

  // Check specific options were extracted
  bool has_all = false, has_human = false, has_reverse = false;
  bool has_a = false;
  for (const auto &opt : doc.options) {
    if (opt.short_opt == "-a" && opt.long_opt == "--all")
      has_all = true;
    if (opt.short_opt == "-h" &&
        opt.long_opt.find("--human") != std::string::npos)
      has_human = true;
    if (opt.short_opt == "-r" && opt.long_opt == "--reverse")
      has_reverse = true;
    if (opt.short_opt == "-a")
      has_a = true;
  }
  EXPECT_TRUE(has_all) << "Should extract -a, --all";
  EXPECT_TRUE(has_human) << "Should extract -h, --human-readable";
  EXPECT_TRUE(has_reverse) << "Should extract -r, --reverse";
}

TEST(DocumentationParserTest, ExtractOutputLabels) {
  DocumentationParser parser;
  auto doc = parser.parse_help("ls", LS_HELP);

  // Debug: print labels
  std::cerr << "Labels: ";
  for (const auto &l : doc.output_labels)
    std::cerr << l << " ";
  std::cerr << std::endl;

  // Should extract "FILE" as an output label (from [FILE] in usage: line and
  // others)
  bool has_file = false;
  for (const auto &label : doc.output_labels) {
    if (label == "FILE")
      has_file = true;
  }
  EXPECT_TRUE(has_file) << "Should extract FILE label";
}

TEST(DocumentationParserTest, LearnFromDocCreatesGraphNodes) {
  CausalModel model;
  DocumentationParser parser;
  auto doc = parser.parse_help("ls", LS_HELP);
  parser.learn_from_doc(model, doc);

  // Command node should exist
  EXPECT_TRUE(model.has_node("ls"));
  EXPECT_GT(model.node_count(), 1); // more than just 'ls'

  // Documentation node should exist
  EXPECT_TRUE(model.has_node("ls_docs"));

  // Should have edges
  EXPECT_TRUE(model.edge_count() > 0);
}

TEST(DocumentationParserTest, TokenClassification) {
  DocumentationParser parser;

  EXPECT_EQ(parser.classify_token("."), "directory");
  EXPECT_EQ(parser.classify_token(".."), "directory");
  EXPECT_EQ(parser.classify_token("file.txt"), "file");
  EXPECT_EQ(parser.classify_token("main.cpp"), "file");
  EXPECT_EQ(parser.classify_token("notes.md"), "file");
  EXPECT_EQ(parser.classify_token("data.json"), "file");
  EXPECT_EQ(parser.classify_token("script.py"), "file");

  // Unknown tokens (no extension, not . or ..)
  EXPECT_EQ(parser.classify_token("unknown"), "unknown");
  EXPECT_EQ(parser.classify_token("SomeDirectory"), "unknown");
}

TEST(DocumentationParserTest, DiscoverTokenMeaning) {
  CausalModel model;
  DocumentationParser parser;

  std::vector<std::string> tokens = {"file.txt", "notes.md", "src", ".hidden",
                                     "data.json"};
  parser.discover_token_meaning(model, tokens, "ls");

  // Each token should have a node
  EXPECT_TRUE(model.has_node("token:file.txt"));
  EXPECT_TRUE(model.has_node("token:notes.md"));
  EXPECT_TRUE(model.has_node("token:data.json"));

  // Tokens with extensions should be linked to concept:file
  EXPECT_TRUE(model.has_edge("token:file.txt", "concept:file"));

  // Source command should be linked to tokens
  EXPECT_TRUE(model.has_edge("ls", "token:file.txt"));
}