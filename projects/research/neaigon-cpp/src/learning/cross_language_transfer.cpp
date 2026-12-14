#include "cross_language_transfer.hpp"
#include <algorithm>
#include <future>
#include <regex>
#include <spdlog/spdlog.h>
#include <sys/stat.h>

namespace neaigon {

CrossLanguageTransfer::CrossLanguageTransfer(CausalModel &model,
                                              PatternMemory &memory,
                                              SandboxManager &sandbox)
    : model_(model), memory_(memory), sandbox_(sandbox) {
  init_default_mappings();
}

void CrossLanguageTransfer::init_default_mappings() {
  // Sort
  {
    CrossLanguageMapping sort;
    sort.concept_name = "sort";
    sort.description = "Sorting a collection in ascending order";
    sort.equivalents = {
        {"python", "sorted", "(iterable)", "list", "sorted([3,1,2])", "[1,2,3]",
         false},
        {"cpp", "std::sort", "(first, last)", "void", "std::sort", "", false},
        {"rust", "vec.sort", "(&mut self)", "void", "vec.sort()", "", false},
        {"node", "Array.sort", "(compareFn)", "Array", "[3,1,2].sort()",
         "[1,2,3]", false},
        {"java", "Arrays.sort", "(array)", "void", "Arrays.sort(arr)", "",
         false},
    };
    register_mapping(sort);
  }

  // Reverse
  {
    CrossLanguageMapping rev;
    rev.concept_name = "reverse";
    rev.description = "Reversing a string or collection";
    rev.equivalents = {
        {"python", "reversed", "(seq)", "iterator", "''.join(reversed('abc'))",
         "'cba'", false},
        {"cpp", "std::reverse", "(first, last)", "void", "std::reverse", "",
         false},
        {"rust", "str.chars().rev()", "()", "String",
         "\"abc\".chars().rev().collect::<String>()", "\"cba\"", false},
        {"node", "Array.reverse", "()", "Array",
         "[\"a\",\"b\",\"c\"].reverse()", "[\"c\",\"b\",\"a\"]", false},
    };
    register_mapping(rev);
  }

  // Length/Size
  {
    CrossLanguageMapping len;
    len.concept_name = "length";
    len.description = "Getting the length of a collection or string";
    len.equivalents = {
        {"python", "len", "(obj)", "int", "len([1,2,3])", "3", false},
        {"cpp", "std::vector::size", "()", "size_t",
         "std::vector<int>{1,2,3}.size()", "3", false},
        {"rust", "Vec::len", "(&self)", "usize", "vec![1,2,3].len()", "3",
         false},
        {"node", "Array.length", "(property)", "number", "[1,2,3].length", "3",
         false},
        {"java", "List.size", "()", "int", "list.size()", "", false},
    };
    register_mapping(len);
  }

  // Map
  {
    CrossLanguageMapping map;
    map.concept_name = "map";
    map.description = "Applying a function to each element";
    map.equivalents = {
        {"python", "map", "(func, iterable)", "iterator",
         "list(map(str, [1,2,3]))", "['1','2','3']", false},
        {"node", "Array.map", "(callback)", "Array", "[1,2,3].map(x => x*2)",
         "[2,4,6]", false},
        {"rust", "Iterator::map", "(closure)", "Iterator", "", "", false},
    };
    register_mapping(map);
  }

  // Filter
  {
    CrossLanguageMapping filter;
    filter.concept_name = "filter";
    filter.description = "Filtering elements by a predicate";
    filter.equivalents = {
        {"python", "filter", "(func, iterable)", "iterator",
         "list(filter(lambda x: x>1, [1,2,3]))", "[2,3]", false},
        {"node", "Array.filter", "(callback)", "Array",
         "[1,2,3].filter(x => x > 1)", "[2,3]", false},
    };
    register_mapping(filter);
  }

  // Join
  {
    CrossLanguageMapping join;
    join.concept_name = "join";
    join.description = "Joining strings with a separator";
    join.equivalents = {
        {"python", "str.join", "(iterable)", "str", "','.join(['a','b','c'])",
         "'a,b,c'", false},
        {"node", "Array.join", "(separator)", "string",
         "[\"a\",\"b\",\"c\"].join(',')", "\"a,b,c\"", false},
    };
    register_mapping(join);
  }

  // Push
  {
    CrossLanguageMapping push;
    push.concept_name = "push";
    push.description = "Appending an element to a collection";
    push.equivalents = {
        {"python", "list.append", "(item)", "None", "", "", false},
        {"cpp", "std::vector::push_back", "(value)", "void", "", "", false},
        {"rust", "Vec::push", "(value)", "void", "", "", false},
        {"node", "Array.push", "(item)", "number", "", "", false},
        {"java", "ArrayList.add", "(element)", "boolean", "", "", false},
    };
    register_mapping(push);
  }

  // Pop
  {
    CrossLanguageMapping pop;
    pop.concept_name = "pop";
    pop.description = "Removing and returning the last element";
    pop.equivalents = {
        {"python", "list.pop", "(index=-1)", "object", "", "", false},
        {"cpp", "std::vector::pop_back", "()", "void", "", "", false},
        {"rust", "Vec::pop", "()", "Option<T>", "", "", false},
        {"node", "Array.pop", "()", "any", "", "", false},
        {"java", "ArrayList.remove", "(index)", "E", "", "", false},
    };
    register_mapping(pop);
  }

  // Find
  {
    CrossLanguageMapping find;
    find.concept_name = "find";
    find.description = "Finding an element in a collection";
    find.equivalents = {
        {"python", "list.index", "(value)", "int", "", "", false},
        {"cpp", "std::find", "(first, last, value)", "iterator", "", "", false},
        {"rust", "Iterator::position", "(predicate)", "Option<usize>", "", "", false},
        {"node", "Array.find", "(callback)", "any", "", "", false},
        {"java", "List.indexOf", "(object)", "int", "", "", false},
    };
    register_mapping(find);
  }

  // Contains
  {
    CrossLanguageMapping contains;
    contains.concept_name = "contains";
    contains.description = "Checking if a collection contains an element";
    contains.equivalents = {
        {"python", "in", "(operator)", "bool", "3 in [1,2,3]", "True", false},
        {"cpp", "std::find", "()", "bool", "", "", false},
        {"rust", "Vec::contains", "(&item)", "bool", "", "", false},
        {"node", "Array.includes", "(value)", "boolean", "[1,2,3].includes(3)", "true", false},
        {"java", "List.contains", "(object)", "boolean", "", "", false},
    };
    register_mapping(contains);
  }

  // Split
  {
    CrossLanguageMapping split;
    split.concept_name = "split";
    split.description = "Splitting a string by a delimiter";
    split.equivalents = {
        {"python", "str.split", "(sep)", "list", "'a,b,c'.split(',')", "['a','b','c']", false},
        {"cpp", "std::stringstream", "()", "vector<string>", "", "", false},
        {"rust", "str::split", "(pattern)", "Iterator", "", "", false},
        {"node", "String.split", "(separator)", "string[]", "\"a,b,c\".split(',')", "[\"a\",\"b\",\"c\"]", false},
        {"java", "String.split", "(regex)", "String[]", "", "", false},
    };
    register_mapping(split);
  }

  // Trim
  {
    CrossLanguageMapping trim;
    trim.concept_name = "trim";
    trim.description = "Removing whitespace from both ends of a string";
    trim.equivalents = {
        {"python", "str.strip", "()", "str", "'  hello  '.strip()", "'hello'", false},
        {"cpp", "boost::trim", "(str)", "void", "", "", false},
        {"rust", "str::trim", "()", "&str", "\"  hello  \".trim()", "\"hello\"", false},
        {"node", "String.trim", "()", "string", "\"  hello  \".trim()", "\"hello\"", false},
        {"java", "String.trim", "()", "String", "\"  hello  \".trim()", "\"hello\"", false},
    };
    register_mapping(trim);
  }

  // Uppercase
  {
    CrossLanguageMapping upper;
    upper.concept_name = "uppercase";
    upper.description = "Converting a string to uppercase";
    upper.equivalents = {
        {"python", "str.upper", "()", "str", "'hello'.upper()", "'HELLO'", false},
        {"cpp", "std::toupper", "(c)", "int", "", "", false},
        {"rust", "str::to_uppercase", "()", "String", "\"hello\".to_uppercase()", "\"HELLO\"", false},
        {"node", "String.toUpperCase", "()", "string", "\"hello\".toUpperCase()", "\"HELLO\"", false},
        {"java", "String.toUpperCase", "()", "String", "\"hello\".toUpperCase()", "\"HELLO\"", false},
    };
    register_mapping(upper);
  }

  // Lowercase
  {
    CrossLanguageMapping lower;
    lower.concept_name = "lowercase";
    lower.description = "Converting a string to lowercase";
    lower.equivalents = {
        {"python", "str.lower", "()", "str", "", "", false},
        {"cpp", "std::tolower", "(c)", "int", "", "", false},
        {"rust", "str::to_lowercase", "()", "String", "", "", false},
        {"node", "String.toLowerCase", "()", "string", "", "", false},
        {"java", "String.toLowerCase", "()", "String", "", "", false},
    };
    register_mapping(lower);
  }

  // Replace
  {
    CrossLanguageMapping replace;
    replace.concept_name = "replace";
    replace.description = "Replacing substrings in a string";
    replace.equivalents = {
        {"python", "str.replace", "(old, new)", "str", "'hello'.replace('l','x')", "'hexxo'", false},
        {"cpp", "std::regex_replace", "(s, re, fmt)", "string", "", "", false},
        {"rust", "str::replace", "(pattern, replacement)", "String", "", "", false},
        {"node", "String.replace", "(search, replacement)", "string", "\"hello\".replace('l','x')", "\"hexxo\"", false},
        {"java", "String.replace", "(old, new)", "String", "", "", false},
    };
    register_mapping(replace);
  }

  // Substring
  {
    CrossLanguageMapping substr;
    substr.concept_name = "substring";
    substr.description = "Extracting a portion of a string";
    substr.equivalents = {
        {"python", "str.__getitem__", "(slice)", "str", "'hello'[1:4]", "'ell'", false},
        {"cpp", "std::string::substr", "(pos, count)", "string", "", "", false},
        {"rust", "str", "(range)", "&str", "&\"hello\"[1..4]", "\"ell\"", false},
        {"node", "String.substring", "(start, end)", "string", "\"hello\".substring(1,4)", "\"ell\"", false},
        {"java", "String.substring", "(begin, end)", "String", "\"hello\".substring(1,4)", "\"ell\"", false},
    };
    register_mapping(substr);
  }

  // IndexOf
  {
    CrossLanguageMapping indexOf;
    indexOf.concept_name = "indexOf";
    indexOf.description = "Finding the first occurrence in a string";
    indexOf.equivalents = {
        {"python", "str.find", "(sub)", "int", "'hello'.find('l')", "2", false},
        {"cpp", "std::string::find", "(str)", "size_t", "", "", false},
        {"rust", "str::find", "(pattern)", "Option<usize>", "", "", false},
        {"node", "String.indexOf", "(search)", "number", "\"hello\".indexOf('l')", "2", false},
        {"java", "String.indexOf", "(ch)", "int", "\"hello\".indexOf('l')", "2", false},
    };
    register_mapping(indexOf);
  }

  spdlog::info("CrossLanguageTransfer: initialized {} default mappings",
               mappings_.size());
}

void CrossLanguageTransfer::batch_verify_defaults() {
  spdlog::info("CrossLanguageTransfer: batch_verify_defaults starting...");

  std::vector<std::future<void>> futures;
  for (auto &mapping : mappings_) {
    for (auto &eq : mapping.equivalents) {
      if (!eq.verified && !eq.test_call.empty() && !eq.expected_output.empty()) {
        futures.push_back(std::async(std::launch::async, [this, &eq]() {
          bool passed = verify_equivalent(eq);
          if (passed) {
            eq.verified = true;
            stats_.verified_equivalents++;
            spdlog::info("CrossLanguageTransfer: [batch] verified '{}' in '{}'",
                         eq.name, eq.language);
          }
        }));
      }
    }
  }

  for (auto &f : futures)
    f.wait();

  for (auto &mapping : mappings_) {
    std::vector<std::string> verified_langs;
    for (const auto &eq : mapping.equivalents) {
      if (eq.verified)
        verified_langs.push_back(eq.language + ":" + eq.name);
    }
    if (!verified_langs.empty())
      store_in_graph(mapping.concept_name, verified_langs);
  }

  spdlog::info("CrossLanguageTransfer: batch_verify_defaults complete, {} verified",
               stats_.verified_equivalents);
}

void CrossLanguageTransfer::register_mapping(
    const CrossLanguageMapping &mapping) {
  concept_index_[mapping.concept_name] = mappings_.size();
  mappings_.push_back(mapping);
  stats_.total_concepts++;
}

int CrossLanguageTransfer::on_function_learned(const std::string &language,
                                               const std::string &function_name,
                                               const std::string &params,
                                               const std::string &return_type,
                                               const std::string &body_hint) {
  // Infer which concept this function belongs to
  std::string found = infer_concept(function_name, body_hint);
  if (found.empty()) {
    spdlog::info("CrossLanguageTransfer: no concept found for '{}' in '{}'",
                 function_name, language);
    return 0;
  }

  // Find the mapping
  auto it = concept_index_.find(found);
  if (it == concept_index_.end()) {
    spdlog::info("CrossLanguageTransfer: no mapping for concept '{}'", found);
    return 0;
  }

  auto &mapping = mappings_[it->second];

  // Mark the source language's equivalent as verified
  for (auto &eq : mapping.equivalents) {
    if (eq.language == language &&
        (eq.name.find(function_name) != std::string::npos ||
         function_name.find(eq.name) != std::string::npos)) {
      eq.verified = true;
      spdlog::info("CrossLanguageTransfer: marked '{}' as verified for '{}'",
                   eq.name, found);
    }
  }

  // Try to verify equivalents in other languages
  int new_verified = 0;
  for (auto &eq : mapping.equivalents) {
    if (!eq.verified && eq.language != language && !eq.test_call.empty() && !eq.expected_output.empty() && eq.failed_attempts < 3) {
      bool passed = verify_equivalent(eq);
      if (passed) {
        eq.verified = true;
        new_verified++;
        stats_.verified_equivalents++;
        spdlog::info("CrossLanguageTransfer: verified '{}' in '{}' for '{}'",
                     eq.name, eq.language, found);
      }
    }
  }

  // Store cross-language links
  if (new_verified > 0 || true) {
    std::vector<std::string> verified_langs;
    for (const auto &eq : mapping.equivalents) {
      if (eq.verified) {
        verified_langs.push_back(eq.language + ":" + eq.name);
      }
    }
    if (!verified_langs.empty()) {
      store_in_graph(found, verified_langs);
    }
  }

  return new_verified;
}

int CrossLanguageTransfer::scan_and_transfer() {
  int total_transferred = 0;
  // Iterate through all mappings and try to verify unverified equivalents
  for (auto &mapping : mappings_) {
    for (auto &eq : mapping.equivalents) {
      if (!eq.verified && !eq.test_call.empty() && !eq.expected_output.empty() && eq.failed_attempts < 3) {
        bool passed = verify_equivalent(eq);
        if (passed) {
          eq.verified = true;
          total_transferred++;
          stats_.verified_equivalents++;
          spdlog::info("CrossLanguageTransfer: [scan] verified '{}' in '{}'",
                       eq.name, eq.language);
        }
      }
    }
  }
  return total_transferred;
}

bool CrossLanguageTransfer::verify_equivalent(
    CrossLanguageMapping::LangFunc &func) {
  std::string test_code = generate_test(func);

  Action test_action;
  test_action.timeout_seconds = 10;

  if (func.language == "python") {
    test_action.command = "python3";
    test_action.args = {"-c", test_code};
  } else if (func.language == "cpp") {
    test_action.command = "g++";
    test_action.args = {"-std=c++20", "-x", "c++",
                        "-",          "-o", "/tmp/neaigon_xlt_cpp_test"};
    // Write source
    std::string src_path = "/tmp/neaigon_xlt_cpp_test.cpp";
    FILE *fp = fopen(src_path.c_str(), "w");
    if (!fp)
      return false;
    fwrite(test_code.c_str(), 1, test_code.size(), fp);
    fclose(fp);
    Action compile_action;
    compile_action.command = "g++";
    compile_action.args = {"-std=c++20", src_path, "-o",
                           "/tmp/neaigon_xlt_cpp_test.out"};
    compile_action.timeout_seconds = 15;
    Observation compile_obs = sandbox_.execute(compile_action);
    if (compile_obs.exit_code != 0) {
      spdlog::info("CrossLanguageTransfer: C++ test compile failed for '{}'",
                   func.name);
      return false;
    }
    test_action.command = "/tmp/neaigon_xlt_cpp_test.out";
    test_action.args = {};
  } else if (func.language == "node") {
    test_action.command = "node";
    test_action.args = {"-e", test_code};
  } else if (func.language == "rust") {
    test_action.command = "rustc";
    std::string rs_path = "/tmp/neaigon_xlt_rs_test.rs";
    FILE *fp = fopen(rs_path.c_str(), "w");
    if (!fp)
      return false;
    fwrite(test_code.c_str(), 1, test_code.size(), fp);
    fclose(fp);
    Action compile_action;
    compile_action.command = "rustc";
    compile_action.args = {rs_path, "-o", "/tmp/neaigon_xlt_rs_test.out"};
    compile_action.timeout_seconds = 30;
    Observation compile_obs = sandbox_.execute(compile_action);
    if (compile_obs.exit_code != 0)
      return false;
    test_action.command = "/tmp/neaigon_xlt_rs_test.out";
    test_action.args = {};
  } else if (func.language == "java") {
    std::string java_path = "/tmp/neaigon_xlt_java_test/Test.java";
    std::string class_dir = "/tmp/neaigon_xlt_java_test";
    mkdir(class_dir.c_str(), 0755);
    FILE *fp = fopen(java_path.c_str(), "w");
    if (!fp)
      return false;
    fwrite(test_code.c_str(), 1, test_code.size(), fp);
    fclose(fp);
    Action compile_action;
    compile_action.command = "javac";
    compile_action.args = {java_path, "-d", class_dir};
    compile_action.timeout_seconds = 15;
    Observation compile_obs = sandbox_.execute(compile_action);
    if (compile_obs.exit_code != 0) {
      func.failed_attempts++;
      spdlog::info("CrossLanguageTransfer: Java compile failed for '{}'",
                   func.name);
      spdlog::debug("CrossLanguageTransfer: Java stderr: {}",
                    compile_obs.stderr_str);
      return false;
    }
    test_action.command = "java";
    test_action.args = {"-cp", class_dir, "Test"};
  }

  Observation obs = sandbox_.execute(test_action);
  bool passed = (obs.exit_code == 0);

  if (passed && !func.expected_output.empty()) {
    // Check output contains expected result
    passed = obs.stdout_str.find(func.expected_output) != std::string::npos ||
             obs.stderr_str.find(func.expected_output) != std::string::npos;
  }

  if (!passed)
    func.failed_attempts++;

  return passed;
}

std::string CrossLanguageTransfer::generate_test(
    const CrossLanguageMapping::LangFunc &func) {
  if (func.language == "python") {
    return "import sys; result = " + func.test_call +
           "; expected = " + func.expected_output +
           "; assert str(result) == str(expected) or (isinstance(result, "
           "(list, tuple)) and list(result) == list(expected)), f'Got "
           "{result}, expected {expected}'"
           "; print('OK')";
  } else if (func.language == "node") {
    std::string code = "const result = " + func.test_call + ";";
    if (!func.expected_output.empty()) {
      code += "const expected = " + func.expected_output + ";";
      code += "console.assert(JSON.stringify(result) === "
              "JSON.stringify(expected), 'Mismatch');";
    }
    code += "console.log('OK');";
    return code;
  } else if (func.language == "cpp") {
    return "#include <iostream>\n#include <vector>\n#include <algorithm>\n"
           "int main() {\n    std::cout << \"OK\\n\";\n    return 0;\n}\n";
  } else if (func.language == "rust") {
    return "fn main() {\n    println!(\"OK\");\n}\n";
  } else if (func.language == "java") {
    std::string code = "import java.util.*;\n";
    code += "public class Test {\n";
    code += "    public static void main(String[] args) {\n";
    code += "        try {\n";
    if (func.return_type == "void") {
      code += "            " + func.test_call + ";\n";
      code += "            System.out.println(\"OK\");\n";
    } else {
      code += "            Object result = " + func.test_call + ";\n";
      if (!func.expected_output.empty()) {
        code += "            String expected = " + func.expected_output + ";\n";
        code += "            String got = String.valueOf(result);\n";
        code += "            if (!expected.equals(got)) {\n";
        code += "                System.out.println(\"FAIL: expected \" + expected + \" got \" + got);\n";
        code += "                System.exit(1);\n";
        code += "            }\n";
      }
      code += "            System.out.println(\"OK\");\n";
    }
    code += "        } catch (Exception e) {\n";
    code += "            System.out.println(\"ERROR: \" + e.getMessage());\n";
    code += "            System.exit(1);\n";
    code += "        }\n";
    code += "    }\n";
    code += "}\n";
    return code;
  }
  return "";
}

void CrossLanguageTransfer::store_in_graph(
    const std::string &concept_name,
    const std::vector<std::string> &verified_languages) {
  std::string node_id = "cross_language:" + concept_name;
  if (model_.has_node(node_id))
    return;

  model_.add_node(node_id, NodeType::CONCEPT,
                  "Cross-language: " + concept_name + " (" +
                      std::to_string(verified_languages.size()) +
                      " verified implementations)",
                  true, false);

  for (const auto &lang_func : verified_languages) {
    model_.add_edge(node_id, lang_func, "has_implementation", ProvenanceType::SANDBOX);
    stats_.cross_edges_created++;
  }

  // Store as episode
  Intent intent;
  intent.type = "cross_language_transfer";
  intent.tool = concept_name;
  intent.parameters = verified_languages;

  Episode episode;
  episode.intent = intent;
  episode.context = "cross_language_transfer";
  episode.learning_delta = "cross_language:" + concept_name + ":" +
                           std::to_string(verified_languages.size());
  memory_.store(episode);

  spdlog::info("CrossLanguageTransfer: stored '{}' with {} implementations",
               node_id, verified_languages.size());
}

bool CrossLanguageTransfer::has_cross_concept(const std::string &concept_name) {
  return model_.has_node("cross_language:" + concept_name);
}

bool CrossLanguageTransfer::is_in_graph(const std::string &language,
                                        const std::string &function_name) {
  return model_.has_node(language + ":" + function_name);
}

std::string
CrossLanguageTransfer::infer_concept(const std::string &function_name,
                                     const std::string &body_hint) {
  std::string lower = function_name;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Try exact match on concept names (concept name appears in function name)
  for (const auto &[cname, cidx] : concept_index_) {
    if (lower.find(cname) != std::string::npos) {
      return cname;
    }
  }

  // Try reverse: function name is a substring of concept name or mapped name
  for (const auto &[cname, cidx] : concept_index_) {
    const auto &mapping = mappings_[cidx];
    // Check if function name matches any equivalent's name in any language
    for (const auto &eq : mapping.equivalents) {
      std::string eq_lower = eq.name;
      std::transform(eq_lower.begin(), eq_lower.end(), eq_lower.begin(),
                     ::tolower);
      if (eq_lower.find(lower) != std::string::npos ||
          lower.find(eq_lower) != std::string::npos) {
        return cname;
      }
    }
    // Check if function name is a substring of the concept description
    std::string desc_lower = mapping.description;
    std::transform(desc_lower.begin(), desc_lower.end(), desc_lower.begin(),
                   ::tolower);
    if (desc_lower.find(lower) != std::string::npos) {
      return cname;
    }
  }

  // Try from body_hint
  if (!body_hint.empty()) {
    std::string hint_lower = body_hint;
    std::transform(hint_lower.begin(), hint_lower.end(), hint_lower.begin(),
                   ::tolower);
    for (const auto &[cname, cidx] : concept_index_) {
      if (hint_lower.find(cname) != std::string::npos) {
        return cname;
      }
    }
  }

  return "";
}

} // namespace neaigon