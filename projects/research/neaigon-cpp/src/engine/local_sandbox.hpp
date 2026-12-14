#pragma once

#include "sandbox.hpp"
#include <string>

namespace neaigon {

// -------------------------------------------------------------------
// LocalSandbox — fork+exec subprocess, no Docker/Chroot required.
// Intended as a flight/offline fallback when no isolation layer
// (Docker, chroot) is available. Provides NO security isolation,
// only process-level timeout.
// -------------------------------------------------------------------
class LocalSandbox : public Sandbox {
public:
  explicit LocalSandbox(std::string workdir = "/tmp");
  Observation execute(const Action &action) override;
  std::string name() const override { return "local"; }
  bool is_isolated() const override { return false; }
  bool setup_environment() override { return true; }

private:
  std::string workdir_;
};

} // namespace neaigon