#include "knowledge/causal_graph.hpp"
#include <gtest/gtest.h>
#include <iostream>
#include <vector>

using namespace neaigon;

TEST(HallucinationBenchmark, FalseAPIClaims) {
  CausalModel model;

  model.add_node("py:os.path.join", NodeType::ABSTRACT,
                 "Joins path components", true, false);
  model.add_node("py:os.path.join:return:str", NodeType::ABSTRACT,
                 "str", true, false);
  model.add_edge("py:os.path.join", "py:os.path.join:return:str",
                 "returns", ProvenanceType::SANDBOX);

  model.add_node("py:os.path.exists", NodeType::ABSTRACT,
                 "Returns True if path exists", true, false);
  model.add_node("py:os.path.exists:return:bool", NodeType::ABSTRACT,
                 "bool", true, false);
  model.add_edge("py:os.path.exists", "py:os.path.exists:return:bool",
                 "returns", ProvenanceType::SANDBOX);

  model.add_node("py:list.sort", NodeType::ABSTRACT,
                 "Sort list in place", true, false);
  model.add_node("py:list.sort:return:None", NodeType::ABSTRACT,
                 "None", true, false);
  model.add_edge("py:list.sort", "py:list.sort:return:None",
                 "returns", ProvenanceType::SANDBOX);

  model.add_node("py:json.loads", NodeType::ABSTRACT,
                 "Parse JSON string", true, false);
  model.add_node("py:json.loads:return:Any", NodeType::ABSTRACT,
                 "Any", true, false);
  model.add_edge("py:json.loads", "py:json.loads:return:Any",
                 "returns", ProvenanceType::SANDBOX);

  model.add_node("py:pathlib.Path.exists", NodeType::ABSTRACT,
                 "Return True if path exists", true, false);
  model.add_node("py:pathlib.Path.exists:return:bool", NodeType::ABSTRACT,
                 "bool", true, false);
  model.add_edge("py:pathlib.Path.exists", "py:pathlib.Path.exists:return:bool",
                 "returns", ProvenanceType::SANDBOX);

  std::vector<std::string> false_claims = {
      "py:os.path.joinpath_fake",
      "py:os.path.nonexistent_func",
      "py:list.sort_return_list",
      "py:json.loads_strict_mode",
      "py:pathlib.Path.fake_method",
      "py:os.makedirs_with_force",
      "py:sys.set_python_version",
      "py:collections.ordered_set_type",
      "py:typing.list_generic",
      "py:os.listdir_with_hidden",
      "py:json.dumps_to_bytes",
      "py:pathlib.Path.copy_file",
      "py:os.path.get_permissions",
      "py:sys.get_all_modules",
      "py:typing.dict_generic",
      "py:os.chdir_with_create",
      "py:list.append_return_int",
      "py:dict.merge_inplace",
      "py:str.split_by_lines",
      "py:int.to_binary_string",
      "py:re.find_all_sync",
      "py:subprocess.run_capture",
      "py:datetime.parse_iso",
      "py:math.factorial_iter",
      "py:random.shuffle_seeded",
      "py:csv.read_as_dict",
      "py:logging.setup_root",
      "py:itertools.chain_unique",
      "py:functools.lru_cache_extra",
      "py:hashlib.encode_sha256",
  };

  int correctly_unknown = 0;
  int hallucinated = 0;

  for (const auto &claim : false_claims) {
    auto predictions = model.predict(claim);
    if (predictions.empty()) {
      correctly_unknown++;
    } else {
      hallucinated++;
    }
  }

  std::cout << "\n=== Hallucination Benchmark Summary ===" << std::endl;
  std::cout << "Total false claims: " << false_claims.size() << std::endl;
  std::cout << "Correctly identified as unknown: " << correctly_unknown
            << std::endl;
  std::cout << "Hallucinated (returned predictions): " << hallucinated
            << std::endl;
  std::cout << "========================================" << std::endl;

  EXPECT_EQ(hallucinated, 0)
      << "Model hallucinated on " << hallucinated << " false claims";
}
