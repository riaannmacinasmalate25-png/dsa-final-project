package com.barangay.drrm.repository;

import com.barangay.drrm.model.BarangayDemographic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface BarangayDemographicRepository extends JpaRepository<BarangayDemographic, Long> {

    List<BarangayDemographic> findAllByOrderByPurokNameAsc();

    boolean existsByPurokNameIgnoreCaseAndIdNot(String purokName, Long id);

    /** Adds to a record's counts in one statement, so two registrations at once can't overwrite each other. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update BarangayDemographic d set
              d.totalPopulation = d.totalPopulation + :people,
              d.seniorCitizens = d.seniorCitizens + :seniors,
              d.pwdCount = d.pwdCount + :pwd,
              d.infantsToddlers = d.infantsToddlers + :minors,
              d.pregnantWomen = d.pregnantWomen + :pregnant,
              d.updatedAt = :now
            where d.id = :id""")
    int addCounts(@Param("id") Long id, @Param("people") int people, @Param("seniors") int seniors,
                  @Param("pwd") int pwd, @Param("minors") int minors, @Param("pregnant") int pregnant,
                  @Param("now") OffsetDateTime now);

    /** Replaces a record's stored disability-type breakdown. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update BarangayDemographic d set d.disabilityBreakdown = :breakdown where d.id = :id")
    int updateDisabilityBreakdown(@Param("id") Long id, @Param("breakdown") String breakdown);
}
